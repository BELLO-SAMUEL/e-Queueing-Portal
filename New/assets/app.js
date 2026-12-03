/* ==========================================================
   app.js - shared helpers used by every page.
   The "database" is the browser's localStorage. We save ONE
   object under the key "equeue_data":
     { entries: [ ...students... ], counter: {2026: 3}, avg: 10, nextId: 4 }
   Each student (entry) looks like:
     { id, trackingId, name, matric, status, queuedAt, messages: [] }
   ========================================================== */

var DATA_KEY  = 'equeue_data';   // where the queue is stored
var STAFF_KEY = 'equeue_staff';  // where the staff account is stored

// ---------- storage ----------
function loadData() {
  var saved = localStorage.getItem(DATA_KEY);
  if (saved) return JSON.parse(saved);
  return { entries: [], counter: {}, avg: 10, nextId: 1 };  // empty queue
}
function saveData(data) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

// ---------- small helpers ----------
// Makes text safe before putting it inside HTML (stops script injection).
function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                     .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function capitalize(word) { return word.charAt(0).toUpperCase() + word.slice(1); }
function timeText(ms) { return new Date(ms).toLocaleTimeString(); }
function statusBadge(status) {
  return '<span class="badge s-' + status + '">' + capitalize(status) + '</span>';
}
function showToast(message, isError) {
  var box = document.createElement('div');
  box.className = 'toast' + (isError ? ' err' : '');
  box.textContent = message;
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 3000);
}

// ---------- queue logic ----------
function findByTracking(data, trackingId) {
  for (var i = 0; i < data.entries.length; i++) {
    if (data.entries[i].trackingId === trackingId) return data.entries[i];
  }
  return null;
}
function findById(data, id) {
  for (var i = 0; i < data.entries.length; i++) {
    if (data.entries[i].id === id) return data.entries[i];
  }
  return null;
}
// Everyone with status "waiting", earliest first.
function waitingList(data) {
  return data.entries
    .filter(function (e) { return e.status === 'waiting'; })
    .sort(function (a, b) { return a.queuedAt - b.queuedAt || a.id - b.id; });
}
// Position in line (1 = next). Only meaningful when status is "waiting".
function getPosition(data, entry) {
  return waitingList(data).indexOf(entry) + 1;
}

// ---------- chat bubbles ----------
// me = 'student' or 'staff' (whose screen we are drawing on)
function drawChat(box, messages, me) {
  if (messages.length === 0) { box.innerHTML = '<div class="chat-empty">No messages yet.</div>'; return; }
  var html = '';
  for (var i = 0; i < messages.length; i++) {
    var m = messages[i];
    var mine = (m.from === me);
    var who = mine ? 'You' : (m.from === 'staff' ? 'Staff' : 'Student');
    html += '<div class="bubble ' + (mine ? 'me' : 'them') + '"><small>' + who + ' · ' +
            timeText(m.time) + '</small>' + esc(m.text) + '</div>';
  }
  box.innerHTML = html;
  box.scrollTop = box.scrollHeight;
}

// ---------- beep (used when a student is called) ----------
function playBeep() {
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) { /* sound not available - ignore */ }
}

// ---------- icons (small SVG drawings) ----------
var ICONS = {
  cap: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>'
};
function icon(name, size) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    ICONS[name] + '</svg>';
}
// Fills every <span data-icon="bell" data-size="20"> with its drawing.
function showIcons() {
  var spans = document.querySelectorAll('[data-icon]');
  for (var i = 0; i < spans.length; i++) {
    spans[i].innerHTML = icon(spans[i].dataset.icon, spans[i].dataset.size || 20);
    spans[i].classList.add('ico');
  }
}

// Runs on every page: draw icons and highlight the current menu link.
window.addEventListener('load', function () {
  showIcons();
  var links = document.querySelectorAll('header nav a');
  for (var i = 0; i < links.length; i++) {
    if (links[i].dataset.nav === document.body.dataset.page) links[i].classList.add('active');
  }
});
