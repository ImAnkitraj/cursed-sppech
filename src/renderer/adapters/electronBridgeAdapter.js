function createElectronBridge(windowApi) {
  return {
    transcribeAudio: (samples) => windowApi.transcribeAudio(samples),
    insertIntoActiveAppStream: (text) => windowApi.insertIntoActiveAppStream(text),
    reportStatus: (state, message, notify = false) => windowApi.reportStatus({ state, message, notify }),
    onPushToTalkStart: (handler) => windowApi.onPushToTalkStart(handler),
    onPushToTalkStop: (handler) => windowApi.onPushToTalkStop(handler)
  };
}

module.exports = {
  createElectronBridge
};
