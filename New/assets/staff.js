/* staff.js - staff login + dashboard.
   Password safety: we never store the password itself. We store a
   random "salt" and the SHA-256 "hash" of (salt + password). At login
   we hash what was typed and compare the two hashes. */

function $(id) { return document.getElementById(id); }

// ---------- password hashing ----------
async function hashPassword(password, salt) {
  var bytes = new TextEncoder().encode(salt + password);
  var buffer = await crypto.subtle.digest('SHA-256', bytes);
  var hex = '';
  new Uint8Array(buffer).forEach(function (b) { hex += b.toString(16).padStart(2, '0'); });
  return hex;
}
function makeSalt() {
  var bytes = crypto.getRandomValues(new Uint8Array(16));
  var salt = '';
  bytes.forEach(function (b) { salt += b.toString(16).padStart(2, '0'); });
  return salt;
}

// ---------- which screen to show ----------
function showView(name) {            // name = 'setupView' | 'loginView' | 'dashView'
  ['setupView', 'loginView', 'dashView'].forEach(function (id) {
    $(id).classList.toggle('hidden', id !== name);
  });
  document.querySelector('[data-nav="staff"]').textContent = (name === 'dashView') ? 'Dashboard' : 'Staff Login';
}
function showError(boxId, text) {
  $(boxId).textContent = text;
  $(boxId).classList.remove('hidden');
}

// ---------- first-time setup ----------
$('setupForm').addEventListener('submit', async function (event) {
  event.preventDefault();
  var user = $('su').value.trim(), pass = $('sp').value;
  if (pass !== $('sc').value) return showError('setupErr', 'Passwords do not match.');
  var salt = makeSalt();
  var hash = await hashPassword(pass, salt);
  localStorage.setItem(STAFF_KEY, JSON.stringify({ user: user, salt: salt, hash: hash }));
  sessionStorage.setItem('equeue_staff_in', 'yes');
  openDashboard();
});

// ---------- login (with a simple lock after 5 wrong tries) ----------
$('loginForm').addEventListener('submit', async function (event) {
  event.preventDefault();
  var lockedUntil = Number(localStorage.getItem('equeue_lock') || 0);
  if (Date.now() < lockedUntil) return showError('loginErr', 'Too many wrong attempts. Wait one minute.');

  var staff = JSON.parse(localStorage.getItem(STAFF_KEY));
  var hash = await hashPassword($('p').value, staff.salt);

  if ($('u').value.trim() === staff.user && hash === staff.hash) {
    localStorage.removeItem('equeue_fails');
    sessionStorage.setItem('equeue_staff_in', 'yes');   // stays logged in until the tab closes
    $('p').value = '';
    openDashboard();
  } else {
    var fails = Number(localStorage.getItem('equeue_fails') || 0) + 1;
    localStorage.setItem('equeue_fails', fails);
    if (fails >= 5) {
      localStorage.setItem('equeue_lock', Date.now() + 60000);
      localStorage.setItem('equeue_fails', 0);
    }
    showError('loginErr', 'Incorrect username or password.');
  }
});

$('logoutBtn').addEventListener('click', function () {
  sessionStorage.removeItem('equeue_staff_in');
  clearInterval(dashTimer);
  showView('loginView');
});

// ---------- dashboard ----------
var dashTimer = null;
function openDashboard() {
  showView('dashView');
  drawDashboard();
  clearInterval(dashTimer);
  dashTimer = setInterval(drawDashboard, 2000);   // refresh every 2 seconds
}

function drawDashboard() {
  var data = loadData();

  // 1. count cards
  var names = ['waiting', 'called', 'serving', 'completed', 'missed'];
  var cards = '';
  names.forEach(function (status) {
    var count = data.entries.filter(function (e) { return e.status === status; }).length;
    cards += '<div class="stat"><span class="pill s-' + status + '">' + capitalize(status) + '</span><b>' + count + '</b></div>';
  });
  $('stats').innerHTML = cards;

  // 2. average minutes label
  $('avgLabel').textContent = 'Average minutes per student (now ' + data.avg + ')';

  // 3. table
  if (data.entries.length === 0) {
    $('rows').innerHTML = '<tr class="empty-row"><td colspan="4">The queue is empty. Students who join will appear here.</td></tr>';
    return;
  }
  var rows = '';
  data.entries.slice().sort(function (a, b) { return a.queuedAt - b.queuedAt; }).forEach(function (e) {
    var last = e.messages[e.messages.length - 1];
    var unread = last && last.from === 'student';      // student wrote last -> needs a reply
    rows +=
      '<tr>' +
        '<td><strong>' + esc(e.trackingId) + '</strong><span class="sub-name">' + esc(e.name) + '</span></td>' +
        '<td>' + esc(e.matric) + '</td>' +
        '<td>' + statusBadge(e.status) + '</td>' +
        '<td><div class="acts">' +
          actionButton('Call', 'called', e) +
          actionButton('Serve', 'serving', e) +
          actionButton('Complete', 'completed', e) +
          actionButton('Missed', 'missed', e) +
          '<button class="btn btn-sm" data-action="requeue" data-id="' + e.id + '"' + (e.status === 'waiting' ? ' disabled' : '') + '>Requeue</button>' +
          '<button class="icon-btn' + (unread ? ' unread' : '') + '" data-action="chat" data-id="' + e.id + '" title="Messages">' +
            icon('chat', 22) + ' ' + e.messages.length + '</button>' +
          '<button class="icon-btn del" data-action="delete" data-id="' + e.id + '" title="Delete">' + icon('trash', 22) + '</button>' +
        '</div></td>' +
      '</tr>';
  });
  $('rows').innerHTML = rows;
}

// A button that sets the student's status. Disabled if already in that status.
function actionButton(label, status, e) {
  return '<button class="btn btn-sm" data-action="status" data-status="' + status + '" data-id="' + e.id + '"' +
         (e.status === status ? ' disabled' : '') + '>' + label + '</button>';
}

// One click listener for ALL table buttons (looks at data-action to know which)
$('rows').addEventListener('click', function (event) {
  var button = event.target.closest('button');
  if (!button) return;
  var id = Number(button.dataset.id);
  var action = button.dataset.action;
  var data = loadData();
  var entry = findById(data, id);
  if (!entry) return;

  if (action === 'status') {
    entry.status = button.dataset.status;
  } else if (action === 'requeue') {
    entry.status = 'waiting';
    entry.queuedAt = Date.now();                 // goes to the back of the line
  } else if (action === 'delete') {
    if (!confirm('Delete ' + entry.trackingId + ' (' + entry.name + ')?')) return;
    data.entries.splice(data.entries.indexOf(entry), 1);
  } else if (action === 'chat') {
    return openChat(id);
  }
  saveData(data);
  drawDashboard();
});

// ---------- top buttons ----------
$('callNext').addEventListener('click', function () {
  var data = loadData();
  var next = waitingList(data)[0];               // first person waiting
  if (!next) return showToast('No one is waiting in the queue.', true);
  next.status = 'called';
  saveData(data);
  drawDashboard();
  showToast('Called ' + next.trackingId);
});

$('resetBtn').addEventListener('click', function () {
  if (!confirm('Reset the queue? This removes ALL students and messages, and numbering restarts at 001.')) return;
  var data = loadData();
  data.entries = [];                             // remove every student
  data.counter = {};                             // restart tracking numbers from 001
  data.nextId = 1;
  saveData(data);
  drawDashboard();
  showToast('Queue reset');
});

$('avgForm').addEventListener('submit', function (event) {
  event.preventDefault();
  var minutes = parseInt($('avg').value, 10);
  if (!(minutes >= 1 && minutes <= 240)) return showToast('Enter minutes between 1 and 240.', true);
  var data = loadData();
  data.avg = minutes;
  saveData(data);
  $('avg').value = '';
  drawDashboard();
  showToast('Average time saved');
});

// ---------- chat window for one student ----------
var chatTimer = null;
function openChat(id) {
  var data = loadData();
  var entry = findById(data, id);
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML =
    '<div class="dialog">' +
      '<div class="dialog-head"><div><h2 style="font-size:1.4rem">Messages</h2>' +
      '<div class="field-label">' + esc(entry.trackingId) + ' · ' + esc(entry.name) + '</div></div>' +
      '<button class="btn btn-sm" id="chatClose">Close</button></div>' +
      '<div class="chat" id="chatBox"></div>' +
      '<form id="chatForm"><textarea id="chatText" maxlength="500" placeholder="Type a reply..."></textarea>' +
      '<button class="btn btn-primary" style="margin-top:1rem">Send reply</button></form>' +
    '</div>';
  document.body.appendChild(overlay);

  function redraw() {
    var e = findById(loadData(), id);
    if (e) drawChat($('chatBox'), e.messages, 'staff');
  }
  function close() { clearInterval(chatTimer); overlay.remove(); drawDashboard(); }

  redraw();
  chatTimer = setInterval(redraw, 2000);
  $('chatClose').onclick = close;
  $('chatForm').onsubmit = function (event) {
    event.preventDefault();
    var text = $('chatText').value.trim();
    if (text === '') return;
    var d = loadData();
    findById(d, id).messages.push({ from: 'staff', text: text, time: Date.now() });
    saveData(d);
    $('chatText').value = '';
    redraw();
  };
}

// ---------- start ----------
if (!localStorage.getItem(STAFF_KEY)) showView('setupView');                  // no account yet
else if (sessionStorage.getItem('equeue_staff_in') === 'yes') openDashboard(); // already logged in
else showView('loginView');
