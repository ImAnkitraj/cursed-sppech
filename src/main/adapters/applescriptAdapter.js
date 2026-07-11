const { spawn } = require('child_process');

function runAppleScript(script, args = []) {
  return new Promise((resolve, reject) => {
    const proc = spawn('osascript', ['-e', script, ...args]);
    let stderr = '';
    let stdout = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('error', reject);

    proc.on('close', (code) => {
      if (code === 0) {
        resolve(stdout.trim());
        return;
      }

      reject(new Error(stderr.trim() || `osascript failed with code ${code}`));
    });
  });
}

module.exports = {
  runAppleScript
};
