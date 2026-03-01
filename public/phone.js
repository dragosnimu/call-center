// ============================================================
// phone.js — Twilio Voice SDK WebRTC Softphone Client
// ============================================================

let device = null;
let activeCall = null;
let timerInterval = null;
let timerSeconds = 0;
let isMuted = false;

// ---- DOM Elements ----
const statusText = document.getElementById('statusText');
const statusDot = document.getElementById('statusDot');
const idlePanel = document.getElementById('idlePanel');
const incomingPanel = document.getElementById('incomingPanel');
const incomingCaller = document.getElementById('incomingCaller');
const activeCallPanel = document.getElementById('activeCallPanel');
const activeCaller = document.getElementById('activeCaller');
const callTimer = document.getElementById('callTimer');
const btnAccept = document.getElementById('btnAccept');
const btnReject = document.getElementById('btnReject');
const btnMute = document.getElementById('btnMute');
const btnHold = document.getElementById('btnHold');
const btnHangup = document.getElementById('btnHangup');
const btnDialpadToggle = document.getElementById('btnDialpadToggle');
const dialpad = document.getElementById('dialpad');
const outboundNumber = document.getElementById('outboundNumber');
const btnCallOut = document.getElementById('btnCallOut');
const logArea = document.getElementById('logArea');

// ---- Logging ----
function log(msg) {
  const time = new Date().toLocaleTimeString('ro-RO');
  logArea.innerHTML += `${time} ${msg}\n`;
  logArea.scrollTop = logArea.scrollHeight;
  console.log(`[Phone] ${msg}`);
}

// ---- UI State Management ----
function showPanel(panel) {
  idlePanel.style.display = 'none';
  incomingPanel.classList.remove('active');
  activeCallPanel.classList.remove('active');

  if (panel === 'idle') idlePanel.style.display = 'block';
  if (panel === 'incoming') incomingPanel.classList.add('active');
  if (panel === 'active') activeCallPanel.classList.add('active');
}

function setStatus(status, text) {
  statusText.textContent = text;
  statusDot.className = 'status-dot ' + status;
}

// ---- Timer ----
function startTimer() {
  timerSeconds = 0;
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timerSeconds++;
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function updateTimerDisplay() {
  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  callTimer.textContent =
    String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

// ---- Initialize Twilio Device ----
async function init() {
  log('Initializing...');

  try {
    // Obține token de la server
    const resp = await fetch('/token');
    const data = await resp.json();
    log('Token received for: ' + data.identity);

    // Inițializare Twilio Device
    // NOTĂ: Pentru SDK 1.x se folosește Twilio.Device.setup()
    // Pentru SDK 2.x se folosește new Device(token)
    Twilio.Device.setup(data.token, {
      codecPreferences: ['opus', 'pcmu'],
      edge: 'frankfurt',
      enableIceRestart: true
    });

    Twilio.Device.on('ready', function() {
      setStatus('available', 'Available');
      showPanel('idle');
      log('Device ready — waiting for calls');
    });

    Twilio.Device.on('incoming', function(conn) {
      activeCall = conn;
      const from = conn.parameters.From || 'Unknown';
      incomingCaller.textContent = from;
      setStatus('connecting', 'Incoming...');
      showPanel('incoming');
      log('Incoming call from: ' + from);

      // Browser notification
      if (Notification.permission === 'granted') {
        new Notification('Apel incoming', { body: 'De la: ' + from, icon: '📞' });
      }
    });

    Twilio.Device.on('connect', function(conn) {
      activeCall = conn;
      const from = conn.parameters.From || conn.message?.To || 'Active Call';
      activeCaller.textContent = from;
      setStatus('busy', 'In Call');
      showPanel('active');
      startTimer();
      log('Call connected');
    });

    Twilio.Device.on('disconnect', function() {
      activeCall = null;
      isMuted = false;
      btnMute.classList.remove('active');
      btnHold.classList.remove('active');
      dialpad.classList.remove('active');
      stopTimer();
      setStatus('available', 'Available');
      showPanel('idle');
      log('Call ended — duration: ' + callTimer.textContent);
    });

    Twilio.Device.on('error', function(error) {
      log('ERROR: ' + error.message);
      setStatus('connecting', 'Error');
    });

    Twilio.Device.on('offline', function() {
      setStatus('connecting', 'Offline');
      log('Device offline — reconnecting...');
    });

    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

  } catch (err) {
    log('INIT ERROR: ' + err.message);
    setStatus('connecting', 'Error');
  }
}

// ---- Call Controls ----
btnAccept.addEventListener('click', () => {
  if (activeCall) {
    activeCall.accept();
    log('Call accepted');
  }
});

btnReject.addEventListener('click', () => {
  if (activeCall) {
    activeCall.reject();
    log('Call rejected');
    activeCall = null;
    showPanel('idle');
    setStatus('available', 'Available');
  }
});

btnMute.addEventListener('click', () => {
  if (activeCall) {
    isMuted = !isMuted;
    activeCall.mute(isMuted);
    btnMute.classList.toggle('active', isMuted);
    log(isMuted ? 'Muted' : 'Unmuted');
  }
});

btnHold.addEventListener('click', () => {
  // Hold se implementează via TwiML update sau DTMF command
  // Simplificat: toggle vizual + log
  btnHold.classList.toggle('active');
  log(btnHold.classList.contains('active') ? 'Hold ON' : 'Hold OFF');
});

btnHangup.addEventListener('click', () => {
  if (activeCall) {
    activeCall.disconnect();
    log('Call hung up');
  }
  Twilio.Device.disconnectAll();
});

// ---- Dialpad ----
btnDialpadToggle.addEventListener('click', () => {
  dialpad.classList.toggle('active');
});

document.querySelectorAll('.dialpad-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const digit = btn.dataset.digit;
    if (activeCall) {
      activeCall.sendDigits(digit);
      log('DTMF: ' + digit);
    }
  });
});

// ---- Outbound Call ----
btnCallOut.addEventListener('click', () => {
  let number = outboundNumber.value.trim();
  if (!number) return;

  // Format: convertește 07xx la +40 7xx
  if (number.startsWith('0') && !number.startsWith('+')) {
    number = '+40' + number.substring(1);
  }

  log('Calling: ' + number);
  setStatus('connecting', 'Dialing...');

  const conn = Twilio.Device.connect({ To: number });
  activeCall = conn;
  activeCaller.textContent = number;
  outboundNumber.value = '';
});

// Enter key to call
outboundNumber.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') btnCallOut.click();
});

// ---- Auto-refresh token every 50 minutes ----
setInterval(async () => {
  try {
    const resp = await fetch('/token');
    const data = await resp.json();
    Twilio.Device.setup(data.token);
    log('Token refreshed');
  } catch (err) {
    log('Token refresh failed: ' + err.message);
  }
}, 50 * 60 * 1000);

// ---- Start ----
init();
