const { GlobalKeyboardListener } = require('node-global-key-listener');

class KeyboardAdapter {
  constructor() {
    this.listener = null;
    this.shiftHeld = false;
    this.lastShiftDownAt = 0;
    this.doubleShiftWindowMs = 350;
    this.listeningSessionActive = false;
    this.skipNextShiftUp = false;
  }

  start({ onShiftDown, onShiftUp, onCancel }) {
    this.listener = new GlobalKeyboardListener();

    this.listener.addListener((event) => {
      const keyName = String(event.name || '').toUpperCase();

      if (event.state === 'DOWN' && (keyName.includes('ESC') || keyName.includes('ESCAPE'))) {
        if (this.listeningSessionActive) {
          this.listeningSessionActive = false;
          if (this.shiftHeld) {
            this.skipNextShiftUp = true;
          }

          if (typeof onCancel === 'function') {
            onCancel();
          }
        }
        return;
      }

      if (!keyName.includes('SHIFT')) {
        return;
      }

      if (event.state === 'DOWN' && !this.shiftHeld) {
        const now = Date.now();
        const isDoubleShift = now - this.lastShiftDownAt <= this.doubleShiftWindowMs;
        this.lastShiftDownAt = now;
        this.shiftHeld = true;

        if (isDoubleShift) {
          this.listeningSessionActive = true;
          if (typeof onShiftDown === 'function') {
            onShiftDown();
          }
        }
        return;
      }

      if (event.state === 'UP' && this.shiftHeld) {
        this.shiftHeld = false;

        if (this.skipNextShiftUp) {
          this.skipNextShiftUp = false;
          return;
        }

        if (this.listeningSessionActive) {
          this.listeningSessionActive = false;
          if (typeof onShiftUp === 'function') {
            onShiftUp();
          }
        }
      }
    });
  }

  stop() {
    if (this.listener && typeof this.listener.removeAllListeners === 'function') {
      this.listener.removeAllListeners();
    }
  }
}

module.exports = {
  KeyboardAdapter
};
