const { Tray, Menu, nativeImage, Notification } = require('electron');
const { STATUS } = require('../../shared/constants');

function createTrayIcon() {
  const dataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAANlBMVEUAAAAAAAD///8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB5vY8JAAAAEXRSTlMAAQMGCQ4QFh8oLkNyd4GOWM7FKAAAAGhJREFUGNNjYMAHGBkYGTk5uUUlJQkGRk5eQVFJVVdPUEgqK6urA4kZmVl5eQWlJcUlJRUYGCQQbGx8RUUFJQMjI2MTE2NjEwsLS0tKiqqampq6ho6NnY2NAAAbPAQH9Nf7gQAAAABJRU5ErkJggg==';
  const image = nativeImage.createFromDataURL(dataUrl);
  image.setTemplateImage(true);
  return image;
}

function formatTrayTitle(state) {
  if (state === STATUS.RECORDING) return 'REC';
  if (state === STATUS.TRANSCRIBING) return 'ASR';
  if (state === STATUS.WRITING) return 'WRITE';
  if (state === STATUS.ERROR) return 'ERR';
  return 'IDLE';
}

class StatusTrayAdapter {
  constructor(onQuit) {
    this.onQuit = onQuit;
    this.tray = null;
    this.status = { state: STATUS.IDLE, message: 'Ready' };
  }

  init() {
    this.tray = new Tray(createTrayIcon());
    this.apply();
  }

  apply() {
    if (!this.tray) {
      return;
    }

    this.tray.setTitle(formatTrayTitle(this.status.state));
    this.tray.setToolTip(`Dictation: ${this.status.state} - ${this.status.message}`);
    this.tray.setContextMenu(
      Menu.buildFromTemplate([
        {
          label: `Status: ${this.status.state} (${this.status.message})`,
          enabled: false
        },
        {
          type: 'separator'
        },
        {
          label: 'Quit Dictation',
          click: this.onQuit
        }
      ])
    );
  }

  update(state, message, options = {}) {
    this.status = {
      state: state || STATUS.IDLE,
      message: message || 'Ready'
    };

    this.apply();

    if (options.notify && Notification.isSupported()) {
      const notification = new Notification({
        title: 'Dictation Status',
        body: `${this.status.state}: ${this.status.message}`
      });
      notification.show();
    }
  }
}

module.exports = {
  StatusTrayAdapter
};
