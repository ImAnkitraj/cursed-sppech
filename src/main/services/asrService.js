const { ASR } = require('../../shared/constants');
const { getConfiguredWhisperModel, getConfiguredAsrRuntimeOptions } = require('../../shared/config');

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
    this.runtimeOptions = getConfiguredAsrRuntimeOptions();

    console.log('[ASR] Model ID:', this.modelId);
    console.log('[ASR] Runtime options:', this.runtimeOptions);
  }

  buildLoadAttempts() {
    const requested = this.runtimeOptions;

    if (requested.quantized === true) {
      return [
        { quantized: true, device: requested.device, dtype: requested.dtype },
        { quantized: true, device: requested.device },
        { quantized: true, device: 'cpu' },
        { quantized: false, device: 'cpu' }
      ];
    }

    if (requested.quantized === false) {
      return [
        { quantized: false, device: requested.device },
        { quantized: false, device: 'cpu' },
        { quantized: true, device: 'cpu' }
      ];
    }

    return [
      { quantized: true, device: requested.device, dtype: requested.dtype },
      { quantized: true, device: requested.device },
      { quantized: true, device: 'cpu' },
      { quantized: false, device: 'cpu' }
    ];
  }

  async tryLoadPipeline(pipeline) {
    const attempts = this.buildLoadAttempts();
    let lastError = null;

    for (const attempt of attempts) {
      try {
        return await pipeline('automatic-speech-recognition', this.modelId, attempt);
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

        if (!message.includes('fetch failed')) {
          continue;
        }

        try {
          return await pipeline('automatic-speech-recognition', this.modelId, {
            ...attempt,
            local_files_only: true
          });
        } catch (localOnlyError) {
          lastError = localOnlyError;
        }
      }
    }

    throw lastError || new Error('Unable to initialize ASR pipeline.');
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

      this.pipeline = await this.tryLoadPipeline(pipeline);
      return this.pipeline;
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
