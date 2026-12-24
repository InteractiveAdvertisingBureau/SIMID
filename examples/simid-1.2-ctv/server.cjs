const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
const port = Number(process.env.PORT ?? 8080);
const fixtures = path.join(__dirname, '../../_legacy_versions/SIMID-1.1/examples/media');
const publicDir = path.join(__dirname, 'public');
const inSceneShot = { start: 45, end: 53, x: 647, y: 347 };
const videoFilter = "scale='trunc(min(854,480*dar)/2)*2':'trunc(min(480,854/dar)/2)*2',pad=854:480:(ow-iw)/2:(oh-ih)/2,setsar=1";
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/home', ['home.html', 'text/html; charset=utf-8']],
  ['/home/trail-club', ['home.html', 'text/html; charset=utf-8']],
  ['/home.css', ['home.css', 'text/css; charset=utf-8']],
  ['/home.js', ['home.js', 'text/javascript; charset=utf-8']],
  ['/fixtures/native-menu.json', ['../fixtures/native-menu.json', 'application/json']],
  ['/fixtures/trail-club-sign.png', ['../fixtures/trail-club-sign.png', 'image/png']],
  ['/fixtures/program-tile.jpg', ['../fixtures/program-tile.jpg', 'image/jpeg']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/player.js', ['player.js', 'text/javascript; charset=utf-8']],
  ['/creative.html', ['creative.html', 'text/html; charset=utf-8']],
  ['/creative.js', ['creative.js', 'text/javascript; charset=utf-8']],
]);

function packageClip(directory, { name, source, start, length, inScene = false }) {
  const placementInputs = inScene ? ['-i', path.join(__dirname, 'fixtures/trail-club-sign.png')] : [];
  const { x, y, start: placementStart, end: placementEnd } = inSceneShot;
  const videoOptions = inScene ? [
    '-filter_complex', "[0:v]" + videoFilter + "[program];[program][1:v]overlay=x=" + x + ":y=" + y +
      ":enable='gte(t," + placementStart + ")*lt(t," + placementEnd + ")'[placed]",
    '-map', '[placed]',
  ] : ['-map', '0:v:0', '-vf', videoFilter];
  const result = spawnSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
    '-ss', String(start), '-i', path.join(fixtures, source), ...placementInputs, '-t', String(length),
    ...videoOptions, '-map', '0:a:0',
    '-r', '24', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
    '-g', '48', '-sc_threshold', '0', '-force_key_frames', 'expr:gte(t,n_forced*2)',
    '-c:a', 'aac', '-ac', '2', '-ar', '48000', '-b:a', '128k',
    '-f', 'hls', '-hls_time', '2', '-hls_playlist_type', 'vod',
    '-hls_segment_filename', name + '-%03d.ts', name + '.m3u8',
  ], { cwd: directory, encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    throw new Error('FFmpeg could not package ' + source + ': ' + (result.error?.message || result.stderr));
  }

  const playlist = fs.readFileSync(path.join(directory, name + '.m3u8'), 'utf8');
  const segments = Array.from(playlist.matchAll(/^#EXTINF:([\d.]+),[^\r\n]*\r?\n([^\r\n]+\.ts)$/gm),
    ([, duration, file]) => ({ duration: Number(duration), file }));
  if (!segments.length) throw new Error('FFmpeg did not produce HLS segments for ' + name);
  return segments;
}

function stitch(directory) {
  const clips = [
    { name: 'program-opening', source: 'Big_Buck_Bunny.mp4', start: 24, length: 12 },
    { name: 'linear-ad', source: 'IAB480-small.mp4', start: 0, length: 6 },
    { name: 'program-resume', source: 'Big_Buck_Bunny.mp4', start: 36, length: 57, inScene: true },
  ].map(clip => packageClip(directory, clip));

  const total = segments => segments.reduce((seconds, segment) => seconds + segment.duration, 0);
  const breakStart = total(clips[0]);
  const breakEnd = breakStart + total(clips[1]);
  const segmentFiles = new Set(clips.flat().map(segment => segment.file));
  const target = Math.ceil(Math.max(...clips.flat().map(segment => segment.duration)));
  const periods = clips.map(segments => segments.map(segment =>
    '#EXTINF:' + segment.duration.toFixed(6) + ',\n/media/' + segment.file).join('\n'));
  const playlist = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:' + target,
    '#EXT-X-MEDIA-SEQUENCE:0',
    '#EXT-X-PLAYLIST-TYPE:VOD',
    '#EXT-X-INDEPENDENT-SEGMENTS',
    periods.join('\n#EXT-X-DISCONTINUITY\n'),
    '#EXT-X-ENDLIST',
    '',
  ].join('\n');
  return {
    playlist,
    segmentFiles,
    timeline: {
      duration: clips.reduce((duration, clip) => duration + total(clip), 0),
      adBreak: { start: breakStart, end: breakEnd },
      overlay: { name: 'Overlay', start: breakEnd + 3, end: breakEnd + 11, creative: '/creative.html' },
      squeezeback: { name: 'Squeezeback', start: breakEnd + 14, end: breakEnd + 23, creative: '/creative.html' },
      inScene: {
        name: 'In-Scene ad', start: breakEnd + inSceneShot.start + 1, end: breakEnd + inSceneShot.end - 1,
        placement: { start: breakEnd + inSceneShot.start, end: breakEnd + inSceneShot.end },
        creative: '/creative.html',
      },
    },
  };
}

function start() {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be between 0 and 65535.');
  const hlsPath = path.join(path.dirname(require.resolve('hls.js')), 'hls.min.js');
  const scratchParent = fs.realpathSync(os.tmpdir());
  const scratch = fs.mkdtempSync(path.join(scratchParent, 'simid-ctv-'));
  process.once('exit', () => {
    const target = fs.realpathSync(scratch);
    if (path.dirname(target) === scratchParent && path.basename(target).startsWith('simid-ctv-')) {
      fs.rmSync(target, { recursive: true, force: true });
    }
  });
  console.log('Packaging program and ad fixtures with FFmpeg…');
  const { playlist, timeline, segmentFiles } = stitch(scratch);

  const server = http.createServer((request, response) => {
    const url = (request.url || '/').split('?')[0];
    function send(type, body) {
      response.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      response.end(body);
    }
    if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' }).end();
    } else if (url === '/native-track/impression' || url === '/native-track/click') {
      console.log('Native Menu ad: ' + url.split('/').pop());
      response.writeHead(204, { 'Cache-Control': 'no-store' }).end();
    } else if (url === '/api/session') {
      send('application/json', JSON.stringify({
        ...timeline,
        playlist: '/hls/' + randomUUID() + '/stream.m3u8',
      }));
    } else if (/^\/hls\/[0-9a-f-]{36}\/stream\.m3u8$/.test(url)) {
      send('application/vnd.apple.mpegurl', playlist);
    } else if (url.startsWith('/media/') && segmentFiles.has(url.slice(7))) {
      send('video/mp2t', fs.readFileSync(path.join(scratch, url.slice(7))));
    } else if (url === '/hls.min.js') {
      send('text/javascript; charset=utf-8', fs.readFileSync(hlsPath));
    } else if (files.has(url)) {
      const [file, type] = files.get(url);
      send(type, fs.readFileSync(path.join(publicDir, file)));
    } else {
      response.writeHead(404).end('Not found');
    }
  });
  server.listen(port, '127.0.0.1', () => {
    console.log('SIMID 1.2 demo: http://127.0.0.1:' + server.address().port + '/');
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => process.exit(0)));
  }
}

try {
  start();
} catch (error) {
  console.error(error.message);
  console.error('Run npm install and install FFmpeg with libx264, or set FFMPEG_PATH.');
  process.exitCode = 1;
}
