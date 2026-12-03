/* track.js - the student's tracking page.
   Every 2 seconds it re-reads the saved data and redraws the page,
   so status, position and messages stay up to date. */

function $(id) { return document.getElementById(id); }

var currentId = null;      // tracking ID being watched
var lastStatus = null;     // used to detect the moment staff call the student
var lastChat = '';         // used to redraw chat only when it changes

var NOTES = {
  called:    "It's your turn! Please proceed to the Student Services Office now.",
  serving:   'You are being served right now.',
  completed: 'Your request has been completed. Thank you!',
  missed:    'You missed your call. Send a message to staff below to be rescheduled.'
};

function startTracking(id) {
  id = id.trim().toUpperCase();
  if (id === '') return;
  currentId = id;
  lastStatus = null;
  lastChat = '';
  $('tid').value = id;
  localStorage.setItem('eq_tracking_id', id);
  history.replaceState(null, '', 'track.html?id=' + encodeURIComponent(id));
  refreshPage();
}

function refreshPage() {
  if (!currentId) return;
  var data = loadData();
  var entry = findByTracking(data, currentId);

  // Not found -> show an error message
  if (!entry) {
    $('error').textContent = 'Tracking ID not found. Check it and try again.';
    $('error').classList.remove('hidden');
    $('result').classList.add('hidden');
    return;
  }
  $('error').classList.add('hidden');
  $('result').classList.remove('hidden');

  // Fill in the card
  $('rId').textContent = entry.trackingId;
  $('rName').textContent = entry.name;
  $('rMatric').textContent = entry.matric;
  $('rStatus').innerHTML = statusBadge(entry.status);

  // Position + estimated wait (only while waiting)
  if (entry.status === 'waiting') {
    var position = getPosition(data, entry);
    var wait = (position - 1) * data.avg;           // people ahead x minutes each
    $('rGrid').classList.remove('hidden');
    $('rPos').textContent = '#' + position;
    $('rWait').textContent = wait === 0 ? 'Next' : '~' + wait + ' min';
    $('rNote').className = 'status-note';
    $('rNote').textContent = position === 1
      ? "You're next in line. Stay close to the office."
      : 'Please wait. Keep this page open; you will get a pop-up when you are called.';
  } else {
    $('rGrid').classList.add('hidden');
    $('rNote').className = 'status-note' + (entry.status === 'called' ? ' called' : '');
    $('rNote').textContent = NOTES[entry.status];
  }

  // Pop-up the moment the status changes to "called"
  if (lastStatus !== null && lastStatus !== 'called' && entry.status === 'called') {
    showCalledPopup(entry);
  }
  lastStatus = entry.status;

  // Redraw chat only if something changed
  var chatNow = JSON.stringify(entry.messages);
  if (chatNow !== lastChat) {
    lastChat = chatNow;
    drawChat($('chat'), entry.messages, 'student');
  }
}

function showCalledPopup(entry) {
  playBeep();
  if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML =
    '<div class="dialog center">' +
      '<div class="bell">' + icon('bell', 36) + '</div>' +
      '<h2>It\'s your turn!</h2>' +
      '<p class="card-sub" style="margin:.8rem 0 1.2rem">Tracking ID ' + esc(entry.trackingId) +
      '. Please proceed to the Student Services Office now.</p>' +
      '<button class="btn btn-primary" id="popupOk">OK, I am on my way</button>' +
    '</div>';
  document.body.appendChild(overlay);
  document.getElementById('popupOk').onclick = function () { overlay.remove(); };
}

// ----- events -----
$('trackForm').addEventListener('submit', function (event) {
  event.preventDefault();
  startTracking($('tid').value);
});

$('copyBtn').addEventListener('click', function () {
  navigator.clipboard.writeText($('rId').textContent);
  showToast('Tracking ID copied');
});

$('msgForm').addEventListener('submit', function (event) {
  event.preventDefault();
  var text = $('msgBody').value.trim();
  if (text === '') return;
  var data = loadData();
  var entry = findByTracking(data, currentId);
  if (!entry) return;
  entry.messages.push({ from: 'student', text: text, time: Date.now() });
  saveData(data);
  $('msgBody').value = '';
  refreshPage();
});

// ----- start -----
var idFromUrl = new URLSearchParams(location.search).get('id');
var idSaved = localStorage.getItem('eq_tracking_id');
if (idFromUrl || idSaved) startTracking(idFromUrl || idSaved);

setInterval(refreshPage, 2000);                       // live updates
window.addEventListener('storage', refreshPage);      // instant update when another tab saves
