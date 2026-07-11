const { ASR } = require('../../shared/constants');
const { getConfiguredWhisperModel } = require('../../shared/config');

function sanitizeTranscription(text) {
  if (typeof text !== 'string') {
    return '';
  }

  return text
    .replace(/\[(?:blank_audio|silence|noise|music|applause|laughter|laughing)\]/gi, ' ')
    .replace(/\[(?:inaudible|unintelligible)\]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

class AsrService {
  constructor() {
    this.pipeline = null;
    this.loadError = null;
    this.modelId = getConfiguredWhisperModel();
  }

  async getPipeline() {
    if (this.pipeline) {
      return this.pipeline;
    }

    if (this.loadError) {
      throw this.loadError;
    }

    try {
      const { pipeline } = await import('@xenova/transformers');

      try {
        this.pipeline = await pipeline('automatic-speech-recognition', this.modelId, {
          quantized: true
        });
        return this.pipeline;
      } catch (primaryError) {
        const message =
          primaryError instanceof Error ? primaryError.message.toLowerCase() : String(primaryError).toLowerCase();

        if (!message.includes('fetch failed')) {
          throw primaryError;
        }

        this.pipeline = await pipeline('automatic-speech-recognition', this.modelId, {
          quantized: true,
          local_files_only: true
        });
        return this.pipeline;
      }
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      const lower = rawMessage.toLowerCase();

      if (lower.includes('fetch failed')) {
        this.loadError = new Error(
          'Model download failed. Connect to internet once and try again, or retry later to use cached files.'
        );
      } else if (lower.includes('local_files_only')) {
        this.loadError = new Error(
          'No cached model found. Connect to internet once so the offline model can be downloaded.'
        );
      } else {
        this.loadError = new Error(`ASR initialization failed: ${rawMessage}`);
      }

      throw this.loadError;
    }
  }

  async transcribe(floatSamples) {
    if (!Array.isArray(floatSamples) || floatSamples.length === 0) {
      return { ok: false, error: 'No audio data received.' };
    }

    try {
      const model = await this.getPipeline();
      const waveform = Float32Array.from(floatSamples);

      const result = await model(waveform, {
        chunk_length_s: ASR.CHUNK_LENGTH_S,
        stride_length_s: ASR.STRIDE_LENGTH_S
      });

      return { ok: true, text: sanitizeTranscription(result?.text || '') };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Transcription failed.' };
    }
  }
}

module.exports = {
  AsrService
};
