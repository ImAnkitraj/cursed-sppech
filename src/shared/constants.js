const CHANNELS = {
  PUSH_TO_TALK_START: 'push-to-talk-start',
  PUSH_TO_TALK_STOP: 'push-to-talk-stop',
  PUSH_TO_TALK_CANCEL: 'push-to-talk-cancel',
  STATUS_UPDATE: 'status-update'
};

const STATUS = {
  IDLE: 'idle',
  RECORDING: 'recording',
  TRANSCRIBING: 'transcribing',
  WRITING: 'writing',
  ERROR: 'error'
};

const ASR = {
  MODEL_ID: 'Xenova/whisper-tiny.en',
  CHUNK_LENGTH_S: 25,
  STRIDE_LENGTH_S: 5
};

const WRITER = {
  STREAM_CHUNK_LENGTH: 8,
  STREAM_CHUNK_DELAY_MS: 18
};

const RECORDER = {
  LIVE_FLUSH_MS: 1800,
  MIN_FLUSH_SAMPLES: 12000,
  SCRIPT_PROCESSOR_BUFFER_SIZE: 4096,
  TARGET_SAMPLE_RATE: 16000
};

module.exports = {
  CHANNELS,
  STATUS,
  ASR,
  WRITER,
  RECORDER
};
