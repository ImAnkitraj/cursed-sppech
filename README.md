# Cursed Speech (Electron)

A background dictation helper that listens when you double-press `Shift` and hold the second press, then types text into the active app.

## Project Structure

- `src/shared/constants.js`: shared constants/contracts for channels, status, and timing
- `src/main/index.js`: composition root (wiring adapters, services, and controllers)
- `src/main/adapters/*`: Electron/OS integration adapters (tray, keyboard, window, permissions, AppleScript)
- `src/main/services/*`: pure application services (ASR, writing, status)
- `src/main/controllers/ipcController.js`: IPC request handling layer
- `src/renderer/preload.js`: secure bridge APIs
- `src/renderer/adapters/electronBridgeAdapter.js`: renderer-side bridge adapter
- `src/renderer/services/*`: recorder workflow and audio capture services
- `src/renderer/background.html`: hidden renderer host page
- `src/renderer/background-recorder.js`: renderer bootstrap

## Run

1. Install dependencies:

   npm install

2. Start app:

   npm start

## Build macOS Desktop App

1. Build an installable macOS package (`.dmg`) and a `.zip` app bundle:

   npm run build:mac

   For both Apple Silicon and Intel outputs:

   npm run build:mac:all

2. Build an unpacked `.app` only (faster, useful for local checks):

   npm run pack:mac

Artifacts are written to the `dist/` folder.

## Usage

1. Focus any editable text field in your IDE or another app.
2. Press `Shift` once, then press `Shift` again quickly and hold the second press to start recording.
3. Keep holding the second `Shift` press to stream text in near real-time.
4. Release `Shift` to finalize the last audio chunk.
5. Press `Esc` while recording to cancel immediately.

## Whisper Model Configuration

You can change the model used for transcription with an environment variable:

   `WHISPER_MODEL_ID=Xenova/whisper-base.en npm start`

You can also tune runtime options (useful for higher models):

- `WHISPER_DEVICE=webgpu` for GPU acceleration when available
- `WHISPER_DTYPE=q4` for 4-bit quantized weights (lower memory)
- `WHISPER_QUANTIZED=true|false` to prefer quantized or full-precision loading

Example:

`WHISPER_MODEL_ID=Xenova/whisper-small.en WHISPER_DEVICE=webgpu WHISPER_DTYPE=q4 WHISPER_QUANTIZED=true npm start`

If `WHISPER_MODEL_ID` is not set, the app falls back to the built-in default in [src/shared/constants.js](src/shared/constants.js).

## Required macOS Permissions

- Microphone access for Electron
- Accessibility access for Electron

Grant both in `System Settings > Privacy & Security`.
