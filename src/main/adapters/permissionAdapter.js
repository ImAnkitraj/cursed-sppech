function setupMediaPermissionHandling(app) {
  app.on('web-contents-created', (_event, contents) => {
    contents.session.setPermissionRequestHandler((_webContents, permission, callback) => {
      const allow = permission === 'media' || permission === 'microphone';
      callback(allow);
    });
  });
}

module.exports = {
  setupMediaPermissionHandling
};
