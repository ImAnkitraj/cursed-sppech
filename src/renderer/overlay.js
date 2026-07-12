const overlay = document.getElementById('overlay');

function applyStatus(status) {
  const state = status && typeof status.state === 'string' ? status.state : 'idle';
  const visualState = state === 'recording' ? 'recording' : 'idle';

  overlay.className = `overlay ${visualState}`;
}

window.electronAPI.onStatusUpdate((payload) => {
  applyStatus(payload);
});

applyStatus({ state: 'idle', message: 'Ready' });
