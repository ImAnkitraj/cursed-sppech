const { GlobalKeyboardListener } = require('node-global-key-listener');

class KeyboardAdapter {
  constructor() {
    this.listener = null;
    this.shiftHeld = false;
    this.lastShiftDownAt = 0;
    this.skipNextShiftUp = false;
    this.doubleShiftWindowMs = 350;
  }

  start({ onShiftDown, onShiftUp, onDoubleShift }) {
    this.listener = new GlobalKeyboardListener();

    this.listener.addListener((event) => {
      const keyName = String(event.name || '').toUpperCase();
      if (!keyName.includes('SHIFT')) {
        return;
      }

      if (event.state === 'DOWN' && !this.shiftHeld) {
        const now = Date.now();
        const isDoubleShift = now - this.lastShiftDownAt <= this.doubleShiftWindowMs;
        this.lastShiftDownAt = now;
        this.shiftHeld = true;

        if (isDoubleShift) {
          this.skipNextShiftUp = true;
          if (typeof onDoubleShift === 'function') {
            onDoubleShift();
          }
          return;
        }

        onShiftDown();
        return;
      }

      if (event.state === 'UP' && this.shiftHeld) {
        this.shiftHeld = false;

        if (this.skipNextShiftUp) {
          this.skipNextShiftUp = false;
          return;
        }

        onShiftUp();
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
