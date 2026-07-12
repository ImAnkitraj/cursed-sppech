let isListening = false;
let audioContext = null;
let mediaStream = null;
let mediaSource = null;
let scriptNode = null;
let muteNode = null;
let recordedChunks = [];
let recordedSampleCount = 0;
let flushTimer = null;
let transcribeQueue = Promise.resolve();
let operationVersion = 0;

const LIVE_FLUSH_MS = 1800;
const MIN_FLUSH_SAMPLES = 12000;
const SCRIPT_PROCESSOR_BUFFER_SIZE = 4096;
const TARGET_SAMPLE_RATE = 16000;

async function reportStatus(state, message, notify = false) {
  try {
    await window.electronAPI.reportStatus({ state, message, notify });
  } catch {
    // Ignore status reporting errors.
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
  if (inputRate === TARGET_SAMPLE_RATE) {
    return input;
  }

  const ratio = inputRate / TARGET_SAMPLE_RATE;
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

function takeBufferedChunks(force) {
  if (recordedChunks.length === 0) {
    return null;
  }

  if (!force && recordedSampleCount < MIN_FLUSH_SAMPLES) {
    return null;
  }

  const chunks = recordedChunks;
  recordedChunks = [];
  recordedSampleCount = 0;
  return chunks;
}

function enqueueTranscription(floatSamples16k, enqueueVersion) {
  transcribeQueue = transcribeQueue
    .then(async () => {
      if (enqueueVersion !== operationVersion) {
        return;
      }

      await reportStatus('transcribing', 'Transcribing audio chunk...');
      const result = await window.electronAPI.transcribeAudio(Array.from(floatSamples16k));

      if (enqueueVersion !== operationVersion) {
        return;
      }

      if (!result.ok || !result.text || !result.text.trim()) {
        if (!result.ok && result.error) {
          console.error('[Dictation] Transcription error:', result.error);
          await reportStatus('error', `Transcription failed: ${result.error}`, true);
        } else {
          if (isListening && enqueueVersion === operationVersion) {
            await reportStatus('recording', 'Listening...');
          }
        }
        return;
      }

      if (enqueueVersion !== operationVersion) {
        return;
      }

      await reportStatus('writing', 'Typing into active app...');
      const writeResult = await window.electronAPI.insertIntoActiveAppStream(result.text.trim());

      if (enqueueVersion !== operationVersion) {
        return;
      }

      if (writeResult.cancelled) {
        return;
      }

      if (!writeResult.ok && writeResult.error) {
        console.error('[Dictation] Insert error:', writeResult.error);
        await reportStatus('error', `Write failed: ${writeResult.error}`, true);
        return;
      }

      await reportStatus(isListening ? 'recording' : 'idle', isListening ? 'Listening...' : 'Ready');
    })
    .catch((error) => {
      console.error('[Dictation] Queue error:', error);
      reportStatus('error', 'Internal queue error while dictating', true).catch(() => {
        // Ignore status errors.
      });
    });

  return transcribeQueue;
}

async function flushBufferedAudio(force) {
  if (!audioContext) {
    return;
  }

  const chunks = takeBufferedChunks(force);
  if (!chunks) {
    return;
  }

  const merged = mergeChunks(chunks);
  const resampled = resampleTo16k(merged, audioContext.sampleRate);
  const enqueueVersion = operationVersion;
  await enqueueTranscription(resampled, enqueueVersion);
}

async function beginRecording() {
  if (isListening) {
    return;
  }

  mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  audioContext = new AudioContext();
  mediaSource = audioContext.createMediaStreamSource(mediaStream);
  scriptNode = audioContext.createScriptProcessor(SCRIPT_PROCESSOR_BUFFER_SIZE, 1, 1);
  muteNode = audioContext.createGain();
  muteNode.gain.value = 0;
  recordedChunks = [];
  recordedSampleCount = 0;
  operationVersion += 1;

  scriptNode.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0);
    recordedChunks.push(new Float32Array(input));
    recordedSampleCount += input.length;
  };

  mediaSource.connect(scriptNode);
  scriptNode.connect(muteNode);
  muteNode.connect(audioContext.destination);
  isListening = true;
  await reportStatus('recording', 'Listening... keep holding second Shift press to continue');

  flushTimer = setInterval(() => {
    flushBufferedAudio(false).catch(() => {
      // Ignore periodic flush errors; queue handles individual failures.
    });
  }, LIVE_FLUSH_MS);
}

function stopInputNodes() {
  if (scriptNode) scriptNode.disconnect();
  if (mediaSource) mediaSource.disconnect();
  if (muteNode) muteNode.disconnect();

  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => {
      track.stop();
    });
  }
}

async function cleanup() {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }

  stopInputNodes();

  if (audioContext) {
    await audioContext.close().catch(() => {
      // Ignore close errors during cleanup.
    });
  }

  audioContext = null;
  mediaStream = null;
  mediaSource = null;
  scriptNode = null;
  muteNode = null;
  recordedChunks = [];
  recordedSampleCount = 0;
  isListening = false;
}

async function emergencyCancel() {
  operationVersion += 1;
  isListening = false;
  await cleanup();
  await reportStatus('idle', 'Cancelled');
}

async function stopAndTranscribe() {
  if (!isListening) {
    return;
  }

  isListening = false;
  await reportStatus('transcribing', 'Stopping and processing final audio...');

  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }

  if (!audioContext || !mediaStream) {
    await cleanup();
    return;
  }

  stopInputNodes();

  await flushBufferedAudio(true);
  await cleanup();
  await transcribeQueue;
  await reportStatus('idle', 'Ready');
}

window.electronAPI.onPushToTalkStart(async () => {
  try {
    await beginRecording();
  } catch {
    await cleanup();
    await reportStatus('error', 'Microphone access failed', true);
  }
});

window.electronAPI.onPushToTalkStop(async () => {
  try {
    await stopAndTranscribe();
  } catch {
    await cleanup();
    await reportStatus('error', 'Failed while stopping transcription', true);
  }
});

window.electronAPI.onPushToTalkCancel(async () => {
  try {
    await emergencyCancel();
  } catch {
    await cleanup();
    await reportStatus('error', 'Failed to cancel active operation', true);
  }
});
