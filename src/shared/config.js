const { ASR } = require('./constants');

function parseBooleanEnv(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') {
    return true;
  }
  if (normalized === 'false') {
    return false;
  }

  return null;
}

function getConfiguredWhisperModel() {
  const envModel = process.env.WHISPER_MODEL_ID;
  if (typeof envModel === 'string' && envModel.trim()) {
    return envModel.trim();
  }

  return ASR.MODEL_ID;
}

function getConfiguredAsrRuntimeOptions() {
  const envDevice = process.env.WHISPER_DEVICE;
  const envDtype = process.env.WHISPER_DTYPE;
  const envQuantized = process.env.WHISPER_QUANTIZED;

  const device = typeof envDevice === 'string' && envDevice.trim() ? envDevice.trim() : 'webgpu';
  const dtype = typeof envDtype === 'string' && envDtype.trim() ? envDtype.trim() : 'q4';
  const quantized = parseBooleanEnv(envQuantized);

  return {
    device,
    dtype,
    quantized
  };
}

module.exports = {
  getConfiguredWhisperModel,
  getConfiguredAsrRuntimeOptions
};
