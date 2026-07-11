const { runAppleScript } = require('./applescriptAdapter');

async function pasteIntoActiveApp(text) {
  const script = `on run argv
set typedText to item 1 of argv
set oldClipboard to the clipboard
tell application "System Events"
  set oldClipboard to the clipboard
end tell
set the clipboard to typedText
tell application "System Events"
  set frontProc to first process whose frontmost is true
  try
    click menu item "Paste" of menu "Edit" of menu bar 1 of frontProc
  on error
    keystroke "v" using command down
  end try
end tell
delay 0.01
set the clipboard to oldClipboard
end run`;

  await runAppleScript(script, [text]);
}

module.exports = {
  pasteIntoActiveApp
};
