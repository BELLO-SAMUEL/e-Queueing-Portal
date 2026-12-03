/* index.js - Join Queue form + Track form on the home page */

var joinForm = document.getElementById('joinForm');
var joinErr  = document.getElementById('joinErr');

joinForm.addEventListener('submit', function (event) {
  event.preventDefault();                       // stop the page from reloading
  var name   = document.getElementById('name').value.trim().replace(/\s+/g, ' ');
  var matric = document.getElementById('matric').value.trim().toUpperCase();

  // 1. Check the input
  if (name.length < 2 || !/^[A-Za-z .'-]+$/.test(name)) { return showError('Enter your full name (letters only).'); }
  if (matric.length < 3) { return showError('Enter a valid matric / ID number.'); }

  var data = loadData();

  // 2. If this student is already in the queue, reuse the same ticket
  for (var i = 0; i < data.entries.length; i++) {
    var e = data.entries[i];
    if (e.matric === matric && (e.status === 'waiting' || e.status === 'called' || e.status === 'serving')) {
      return goToTracking(e.trackingId);
    }
  }

  // 3. Make the tracking ID:  first 3 letters of first name + year + running number
  var prefix = name.split(' ')[0].replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3);
  while (prefix.length < 3) { prefix += 'X'; }
  var year = new Date().getFullYear();
  var number = (data.counter[year] || 0) + 1;         // next number for this year
  data.counter[year] = number;
  var trackingId = prefix + '/' + year + '/' + String(number).padStart(3, '0');   // e.g. BEL/2026/001

  // 4. Save the new student at the back of the queue
  data.entries.push({
    id: data.nextId++,
    trackingId: trackingId,
    name: name,
    matric: matric,
    status: 'waiting',
    queuedAt: Date.now(),
    messages: []
  });
  saveData(data);
  goToTracking(trackingId);
});

function showError(text) {
  joinErr.textContent = text;
  joinErr.classList.remove('hidden');
}
function goToTracking(trackingId) {
  localStorage.setItem('eq_tracking_id', trackingId);   // remember it on this device
  location.href = 'track.html?id=' + encodeURIComponent(trackingId);
}

// "Track My Position" form: just open the tracking page with the typed ID
var trackForm = document.getElementById('trackForm');
trackForm.addEventListener('submit', function (event) {
  event.preventDefault();
  var id = trackForm.tid.value.trim().toUpperCase();
  if (id) location.href = 'track.html?id=' + encodeURIComponent(id);
});
