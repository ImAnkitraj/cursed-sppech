const { BrowserWindow } = require('electron');
const path = require('path');
const { CHANNELS } = require('../../shared/constants');

class RecorderWindowAdapter {
  constructor() {
    this.window = null;
  }

  create() {
    this.window = new BrowserWindow({
      show: false,
      width: 320,
      height: 180,
      skipTaskbar: true,
      webPreferences: {
        preload: path.join(__dirname, '../../renderer/preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    });

    this.window.loadFile(path.join(__dirname, '../../renderer/background.html'));
  }

  notifyPushToTalkStart() {
    this.send(CHANNELS.PUSH_TO_TALK_START);
  }

  notifyPushToTalkStop() {
    this.send(CHANNELS.PUSH_TO_TALK_STOP);
  }

  notifyPushToTalkCancel() {
    this.send(CHANNELS.PUSH_TO_TALK_CANCEL);
  }

  send(channel) {
    if (!this.window || this.window.isDestroyed()) {
      return;
    }

    this.window.webContents.send(channel);
  }
}

module.exports = {
  RecorderWindowAdapter
};
