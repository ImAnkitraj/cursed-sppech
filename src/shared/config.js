const { ASR } = require('./constants');

function getPackageConfiguredModel() {
  try {
    // package.json is at repo root.
    const pkg = require('../../package.json');
    const model = pkg && pkg.dictation && pkg.dictation.whisperModel;
    return typeof model === 'string' && model.trim() ? model.trim() : null;
  } catch {
    return null;
  }
}

function getConfiguredWhisperModel() {
  const envModel = process.env.WHISPER_MODEL_ID;
  if (typeof envModel === 'string' && envModel.trim()) {
    return envModel.trim();
  }

  const packageModel = getPackageConfiguredModel();
  if (packageModel) {
    return packageModel;
  }

  return ASR.MODEL_ID;
}

module.exports = {
  getConfiguredWhisperModel
};
