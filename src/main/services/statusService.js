const { STATUS } = require('../../shared/constants');

class StatusService {
  constructor(statusTrayAdapter, overlayWindowAdapter = null) {
    this.statusTrayAdapter = statusTrayAdapter;
    this.overlayWindowAdapter = overlayWindowAdapter;
  }

  set(state, message, options = {}) {
    const payload = {
      state: state || STATUS.IDLE,
      message: message || 'Ready'
    };

    this.statusTrayAdapter.update(payload.state, payload.message, options);
    if (this.overlayWindowAdapter) {
      this.overlayWindowAdapter.updateStatus(payload);
    }
  }

  report(payload) {
    const state = payload && typeof payload.state === 'string' ? payload.state : STATUS.IDLE;
    const message = payload && typeof payload.message === 'string' ? payload.message : 'Ready';
    const notify = Boolean(payload && payload.notify);
    this.set(state, message, { notify });
    return { ok: true };
  }
}

module.exports = {
  StatusService
};
