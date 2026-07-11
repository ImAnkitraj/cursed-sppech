function registerIpcHandlers({ ipcMain, asrService, writerService, statusService }) {
  ipcMain.handle('transcribe-audio', async (_event, floatSamples) => {
    return asrService.transcribe(floatSamples);
  });

  ipcMain.handle('insert-into-active-app', async (_event, text) => {
    return writerService.insert(text);
  });

  ipcMain.handle('insert-into-active-app-stream', async (_event, text) => {
    return writerService.insertStream(text);
  });

  ipcMain.handle('report-status', async (_event, payload) => {
    return statusService.report(payload);
  });
}

module.exports = {
  registerIpcHandlers
};
