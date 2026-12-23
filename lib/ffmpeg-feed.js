// Optional camera feed through ffmpeg, for webcams the SDK's own camera reader can't open
// (for example DroidCam, whose frames arrive bottom-up). ffmpeg reads the DirectShow device
// and we push raw BGR frames into the SDK with useCustomInput() + sendFrame().
// Frames stay in memory: nothing is written to disk.
const { spawn } = require('child_process');

function startFeed(sdk, S, { device, width = 640, height = 480, fps = 30, onError } = {}) {
  const frameBytes = width * height * 3;
  const ff = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error',
    '-f', 'dshow', '-rtbufsize', '64M', '-framerate', String(fps), '-video_size', `${width}x${height}`,
    '-i', `video=${device}`,
    '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-',
  ], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });

  let chunks = [], have = 0, lastTs = 0;
  ff.stdout.on('data', (buf) => {
    chunks.push(buf); have += buf.length;
    while (have >= frameBytes) {
      const all = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
      const frame = all.subarray(0, frameBytes);
      const rest = all.subarray(frameBytes);
      chunks = rest.length ? [rest] : []; have = rest.length;
      let ts = Math.round(performance.now() * 1000);
      if (ts <= lastTs) ts = lastTs + 1;
      lastTs = ts;
      try { sdk.sendFrame(frame, width, height, width * 3, S.PixelFormat.kBGR, ts); } catch {}
    }
  });
  ff.stderr.on('data', (d) => onError && onError(String(d).trim()));
  ff.on('error', (e) => onError && onError(`ffmpeg not found: ${e.message}`));
  return { stop: () => { try { ff.kill(); } catch {} } };
}

module.exports = { startFeed };
