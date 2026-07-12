const { WRITER } = require('../../shared/constants');

function splitTextForStreaming(text, maxChunkLength) {
  const tokens = text.match(/\S+\s*/g) || [];
  const chunks = [];
  let current = '';

  for (const token of tokens) {
    if ((current + token).length > maxChunkLength && current.length > 0) {
      chunks.push(current);
      current = token;
      continue;
    }

    current += token;
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function withPermissionMessage(baseMessage) {
  return `${baseMessage}. Allow Accessibility access for Electron in System Settings > Privacy & Security > Accessibility.`;
}

class WriterService {
  constructor(activeAppAdapter) {
    this.activeAppAdapter = activeAppAdapter;
    this.streamVersion = 0;
  }

  cancelActiveStream() {
    this.streamVersion += 1;
  }

  async insert(text) {
    if (typeof text !== 'string' || !text.trim()) {
      return { ok: false, error: 'No text to insert.' };
    }

    try {
      await this.activeAppAdapter.pasteIntoActiveApp(text);
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Insert failed.';
      return { ok: false, error: withPermissionMessage(message) };
    }
  }

  async insertStream(text) {
    if (typeof text !== 'string' || !text.trim()) {
      return { ok: false, error: 'No text to insert.' };
    }

    try {
      const operationVersion = this.streamVersion;
      const chunks = splitTextForStreaming(text, WRITER.STREAM_CHUNK_LENGTH);
      for (const chunk of chunks) {
        if (operationVersion !== this.streamVersion) {
          return { ok: false, cancelled: true, error: 'Write cancelled.' };
        }

        await this.activeAppAdapter.pasteIntoActiveApp(chunk);

        if (operationVersion !== this.streamVersion) {
          return { ok: false, cancelled: true, error: 'Write cancelled.' };
        }

        await sleep(WRITER.STREAM_CHUNK_DELAY_MS);
      }

      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Stream insert failed.';
      return { ok: false, error: withPermissionMessage(message) };
    }
  }
}

module.exports = {
  WriterService
};
