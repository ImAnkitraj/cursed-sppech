const { RECORDER } = require('../../shared/constants');

class AudioCaptureService {
  constructor() {
    this.audioContext = null;
    this.mediaStream = null;
    this.mediaSource = null;
    this.scriptNode = null;
    this.muteNode = null;
    this.recordedChunks = [];
    this.recordedSampleCount = 0;
    this.isListening = false;
  }

  get listening() {
    return this.isListening;
  }

  async start() {
    if (this.isListening) {
      return;
    }

    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.audioContext = new AudioContext();
    this.mediaSource = this.audioContext.createMediaStreamSource(this.mediaStream);
    this.scriptNode = this.audioContext.createScriptProcessor(RECORDER.SCRIPT_PROCESSOR_BUFFER_SIZE, 1, 1);
    this.muteNode = this.audioContext.createGain();
    this.muteNode.gain.value = 0;
    this.recordedChunks = [];
    this.recordedSampleCount = 0;

    this.scriptNode.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      this.recordedChunks.push(new Float32Array(input));
      this.recordedSampleCount += input.length;
    };

    this.mediaSource.connect(this.scriptNode);
    this.scriptNode.connect(this.muteNode);
    this.muteNode.connect(this.audioContext.destination);
    this.isListening = true;
  }

  takeBufferedChunks(force) {
    if (this.recordedChunks.length === 0) {
      return null;
    }

    if (!force && this.recordedSampleCount < RECORDER.MIN_FLUSH_SAMPLES) {
      return null;
    }

    const chunks = this.recordedChunks;
    this.recordedChunks = [];
    this.recordedSampleCount = 0;
    return chunks;
  }

  get sampleRate() {
    return this.audioContext ? this.audioContext.sampleRate : RECORDER.TARGET_SAMPLE_RATE;
  }

  stopInputNodes() {
    if (this.scriptNode) this.scriptNode.disconnect();
    if (this.mediaSource) this.mediaSource.disconnect();
    if (this.muteNode) this.muteNode.disconnect();

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => {
        track.stop();
      });
    }
  }

  async cleanup() {
    this.stopInputNodes();

    if (this.audioContext) {
      await this.audioContext.close().catch(() => {
        // Ignore close errors during cleanup.
      });
    }

    this.audioContext = null;
    this.mediaStream = null;
    this.mediaSource = null;
    this.scriptNode = null;
    this.muteNode = null;
    this.recordedChunks = [];
    this.recordedSampleCount = 0;
    this.isListening = false;
  }
}

function mergeChunks(chunks) {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Float32Array(totalLength);

  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  return merged;
}

function resampleTo16k(input, inputRate) {
  if (inputRate === RECORDER.TARGET_SAMPLE_RATE) {
    return input;
  }

  const ratio = inputRate / RECORDER.TARGET_SAMPLE_RATE;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i += 1) {
    const index = i * ratio;
    const low = Math.floor(index);
    const high = Math.min(low + 1, input.length - 1);
    const weight = index - low;
    output[i] = input[low] * (1 - weight) + input[high] * weight;
  }

  return output;
}

module.exports = {
  AudioCaptureService,
  mergeChunks,
  resampleTo16k
};
