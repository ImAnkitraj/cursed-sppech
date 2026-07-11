const { GlobalKeyboardListener } = require('node-global-key-listener');

class KeyboardAdapter {
  constructor() {
    this.listener = null;
    this.shiftHeld = false;
  }

  start({ onShiftDown, onShiftUp }) {
    this.listener = new GlobalKeyboardListener();

    this.listener.addListener((event) => {
      const keyName = String(event.name || '').toUpperCase();
      if (!keyName.includes('SHIFT')) {
        return;
      }

      if (event.state === 'DOWN' && !this.shiftHeld) {
        this.shiftHeld = true;
        onShiftDown();
        return;
      }

      if (event.state === 'UP' && this.shiftHeld) {
        this.shiftHeld = false;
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
