// Windows can't load the SDK's DLLs from a path longer than 260 characters.
// When the project sits in a deep folder, copy the native runtime to a short
// folder once and point the SDK at it with SMARTSPECTRA_CAPI_PATH.
const fs = require('fs');
const path = require('path');
const os = require('os');

function ensure() {
  if (process.platform !== 'win32' || process.env.SMARTSPECTRA_CAPI_PATH) return;
  const pkg = path.dirname(require.resolve('@smartspectra/node-sdk-win32-x64/package.json'));
  const dll = path.join(pkg, 'smartspectra_capi.dll');
  if (dll.length < 200) return;                       // short enough already
  const ver = require(path.join(pkg, 'package.json')).version;
  const dest = path.join(os.tmpdir(), `ssrt-${ver}`);
  if (!fs.existsSync(path.join(dest, 'smartspectra_capi.dll'))) fs.cpSync(pkg, dest, { recursive: true });
  process.env.SMARTSPECTRA_CAPI_PATH = path.join(dest, 'smartspectra_capi.dll');
}
module.exports = { ensure };
