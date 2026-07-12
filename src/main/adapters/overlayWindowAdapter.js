const { BrowserWindow, screen } = require('electron');
const path = require('path');
const { CHANNELS, STATUS } = require('../../shared/constants');

class OverlayWindowAdapter {
  constructor() {
    this.window = null;
    this.listeningActive = false;
  }

  create() {
    const display = screen.getPrimaryDisplay();
    const bounds = display.bounds;

    this.window = new BrowserWindow({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      show: false,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      focusable: false,
      hasShadow: false,
      webPreferences: {
        preload: path.join(__dirname, '../../renderer/preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    });

    this.window.setAlwaysOnTop(true, 'screen-saver');
    this.window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    this.window.setIgnoreMouseEvents(true, { forward: true });
    this.window.loadFile(path.join(__dirname, '../../renderer/overlay.html'));

    this.window.once('ready-to-show', () => {
      this.positionCenter();
    });
  }

  positionCenter() {
    if (!this.window || this.window.isDestroyed()) {
      return;
    }

    const display = screen.getPrimaryDisplay();
    const bounds = display.bounds;
    this.window.setBounds({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height
    });
  }

  updateStatus(status) {
    if (!this.listeningActive) {
      this.hide();
    }

    this.send(CHANNELS.STATUS_UPDATE, status);
  }

  setListeningActive(active) {
    this.listeningActive = Boolean(active);

    if (this.listeningActive) {
      this.show();
    } else {
      this.hide();
    }
  }

  show() {
    if (!this.window || this.window.isDestroyed()) {
      return;
    }

    this.positionCenter();
    if (!this.window.isVisible()) {
      this.window.showInactive();
    }
  }

  hide() {
    if (!this.window || this.window.isDestroyed()) {
      return;
    }

    if (this.window.isVisible()) {
      this.window.hide();
    }
  }

  send(channel, payload) {
    if (!this.window || this.window.isDestroyed()) {
      return;
    }

    this.window.webContents.send(channel, payload);
  }
}

module.exports = {
  OverlayWindowAdapter
};
