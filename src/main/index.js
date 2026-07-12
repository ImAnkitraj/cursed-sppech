const { app } = require('electron');
const { ipcMain } = require('electron');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({
  path: path.resolve(__dirname, '../../.env')
});

// Keep ONNX Runtime logs focused on actionable failures (hide non-fatal model warnings).
if (!process.env.ORT_LOG_SEVERITY_LEVEL) {
  process.env.ORT_LOG_SEVERITY_LEVEL = '3';
}

const { setupMediaPermissionHandling } = require('./adapters/permissionAdapter');
const { RecorderWindowAdapter } = require('./adapters/recorderWindowAdapter');
const { OverlayWindowAdapter } = require('./adapters/overlayWindowAdapter');
const { KeyboardAdapter } = require('./adapters/keyboardAdapter');
const { StatusTrayAdapter } = require('./adapters/statusTrayAdapter');
const activeAppAdapter = require('./adapters/activeAppAdapter');
const { AsrService } = require('./services/asrService');
const { WriterService } = require('./services/writerService');
const { StatusService } = require('./services/statusService');
const { registerIpcHandlers } = require('./controllers/ipcController');
const { STATUS } = require('../shared/constants');

let recorderWindow = null;
let overlayWindow = null;
let keyboard = null;
let statusTray = null;
let statusService = null;

const asrService = new AsrService();
const writerService = new WriterService(activeAppAdapter);

function setupBackgroundApp() {
  recorderWindow = new RecorderWindowAdapter();
  recorderWindow.create();

  overlayWindow = new OverlayWindowAdapter();
  overlayWindow.create();

  statusTray = new StatusTrayAdapter(() => {
    app.quit();
  });
  statusTray.init();
  statusService = new StatusService(statusTray, overlayWindow);
  statusService.set(STATUS.IDLE, 'Ready');

  keyboard = new KeyboardAdapter();
  keyboard.start({
    onShiftDown: () => {
      overlayWindow.setListeningActive(true);
      recorderWindow.notifyPushToTalkStart();
    },
    onShiftUp: () => {
      overlayWindow.setListeningActive(false);
      recorderWindow.notifyPushToTalkStop();
    },
    onDoubleShift: () => {
      overlayWindow.setListeningActive(false);
      writerService.cancelActiveStream();
      recorderWindow.notifyPushToTalkCancel();
      statusService.set(STATUS.IDLE, 'Cancelled');
    }
  });
}

app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide();
  }

  setupMediaPermissionHandling(app);
  setupBackgroundApp();

  registerIpcHandlers({
    ipcMain,
    asrService,
    writerService,
    statusService
  });
});

app.on('window-all-closed', () => {
  // Keep running as a background dictation helper.
});

app.on('before-quit', () => {
  if (keyboard) {
    keyboard.stop();
  }
});
