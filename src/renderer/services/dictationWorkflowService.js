const { STATUS, RECORDER } = require('../../shared/constants');
const { AudioCaptureService, mergeChunks, resampleTo16k } = require('./audioCaptureService');

class DictationWorkflowService {
  constructor(electronBridge) {
    this.bridge = electronBridge;
    this.capture = new AudioCaptureService();
    this.flushTimer = null;
    this.transcribeQueue = Promise.resolve();
  }

  async reportStatus(state, message, notify = false) {
    try {
      await this.bridge.reportStatus(state, message, notify);
    } catch {
      // Ignore status reporting errors.
    }
  }

  enqueueTranscription(floatSamples16k) {
    this.transcribeQueue = this.transcribeQueue
      .then(async () => {
        await this.reportStatus(STATUS.TRANSCRIBING, 'Transcribing audio chunk...');
        const result = await this.bridge.transcribeAudio(Array.from(floatSamples16k));
        if (!result.ok || !result.text || !result.text.trim()) {
          if (!result.ok && result.error) {
            console.error('[Dictation] Transcription error:', result.error);
            await this.reportStatus(STATUS.ERROR, `Transcription failed: ${result.error}`, true);
          } else {
            await this.reportStatus(STATUS.RECORDING, 'Listening...');
          }
          return;
        }

        await this.reportStatus(STATUS.WRITING, 'Typing into active app...');
        const writeResult = await this.bridge.insertIntoActiveAppStream(result.text.trim());
        if (!writeResult.ok && writeResult.error) {
          console.error('[Dictation] Insert error:', writeResult.error);
          await this.reportStatus(STATUS.ERROR, `Write failed: ${writeResult.error}`, true);
          return;
        }

        await this.reportStatus(
          this.capture.listening ? STATUS.RECORDING : STATUS.IDLE,
          this.capture.listening ? 'Listening...' : 'Ready'
        );
      })
      .catch((error) => {
        console.error('[Dictation] Queue error:', error);
        this.reportStatus(STATUS.ERROR, 'Internal queue error while dictating', true).catch(() => {
          // Ignore status errors.
        });
      });

    return this.transcribeQueue;
  }

  async flushBufferedAudio(force) {
    if (!this.capture.audioContext) {
      return;
    }

    const chunks = this.capture.takeBufferedChunks(force);
    if (!chunks) {
      return;
    }

    const merged = mergeChunks(chunks);
    const resampled = resampleTo16k(merged, this.capture.sampleRate);
    await this.enqueueTranscription(resampled);
  }

  async startRecording() {
    if (this.capture.listening) {
      return;
    }

    await this.capture.start();
    await this.reportStatus(STATUS.RECORDING, 'Listening... keep holding second Shift press to continue');

    this.flushTimer = setInterval(() => {
      this.flushBufferedAudio(false).catch(() => {
        // Ignore periodic flush errors; queue handles individual failures.
      });
    }, RECORDER.LIVE_FLUSH_MS);
  }

  async stopRecording() {
    if (!this.capture.listening) {
      return;
    }

    this.capture.isListening = false;
    await this.reportStatus(STATUS.TRANSCRIBING, 'Stopping and processing final audio...');

    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    if (!this.capture.audioContext || !this.capture.mediaStream) {
      await this.capture.cleanup();
      return;
    }

    this.capture.stopInputNodes();

    await this.flushBufferedAudio(true);
    await this.capture.cleanup();
    await this.transcribeQueue;
    await this.reportStatus(STATUS.IDLE, 'Ready');
  }

  async safeStart() {
    try {
      await this.startRecording();
    } catch {
      await this.capture.cleanup();
      await this.reportStatus(STATUS.ERROR, 'Microphone access failed', true);
    }
  }

  async safeStop() {
    try {
      await this.stopRecording();
    } catch {
      await this.capture.cleanup();
      await this.reportStatus(STATUS.ERROR, 'Failed while stopping transcription', true);
    }
  }
}

module.exports = {
  DictationWorkflowService
};
