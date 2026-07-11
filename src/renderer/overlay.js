const overlay = document.getElementById('overlay');

function applyStatus(status) {
  const state = status && typeof status.state === 'string' ? status.state : 'idle';

  overlay.className = `overlay ${state}`;
}

window.electronAPI.onStatusUpdate((payload) => {
  applyStatus(payload);
});

applyStatus({ state: 'idle', message: 'Ready' });
