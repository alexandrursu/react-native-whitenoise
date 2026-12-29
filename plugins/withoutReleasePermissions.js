const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Libraries add these, but the app does not need them. Without INTERNET, Android itself keeps the
// app offline. Only release builds are changed, because development builds load code from the Mac.
const REMOVED = [
  'INTERNET',
  'READ_EXTERNAL_STORAGE',
  'SYSTEM_ALERT_WINDOW',
  'VIBRATE',
  'WRITE_EXTERNAL_STORAGE',
];

module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, 'app/src/release');
      const lines = REMOVED.map(
        (name) => `  <uses-permission android:name="android.permission.${name}" tools:node="remove" />`,
      );
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(
        path.join(folder, 'AndroidManifest.xml'),
        `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">\n${lines.join('\n')}\n</manifest>\n`,
      );
      return mod;
    },
  ]);
