'use strict';

const get = id => document.getElementById(id);
const video = get('video');
const viewport = get('screen');
const slot = get('creative-slot');
const play = get('play');
const dismiss = get('dismiss');
const panel = get('panel');
const diagnostics = get('diagnostics');
const controls = [...get('remote-controls').querySelectorAll('button')];
const handshakeTimeout = 1600;
const pausePlacement = { name: 'Pause ad', creative: '/creative.html' };
const screensaverPlacement = { name: 'Screensaver ad', creative: '/creative.html' };
const screensaverDelay = 6000;
let session;
let overlay;
let attempted;
let pauseAttempted = false;
let idleTimer;
let screensaverRequested = false;
let screensaverDismissKey;
let inBreak = false;
let hasPlayed = false;

function log(message) {
  const entry = document.createElement('li');
  entry.textContent = video.currentTime.toFixed(1) + 's · ' + message;
  get('events').prepend(entry);
}

function readMessage(event) {
  if (!overlay || event.source !== overlay.frame.contentWindow || event.origin !== 'null' ||
      typeof event.data !== 'string' || event.data.length > 4096) return;
  try {
    const message = JSON.parse(event.data);
    if (typeof message?.sessionId === 'string' && message.sessionId.length <= 128 &&
        Number.isInteger(message.messageId) && message.messageId > overlay.lastId &&
        Number.isFinite(message.timestamp)) return message;
  } catch {
    // A malformed message is not part of the demo session.
  }
}

function send(type, args = {}) {
  const id = overlay.nextId++;
  overlay.frame.contentWindow.postMessage(JSON.stringify({
    sessionId: overlay.sessionId, messageId: id, timestamp: Date.now(), type, args,
  }), '*'); // The source-bound creative has an opaque sandbox origin.
  return id;
}

function restoreLayout() {
  if (!viewport.classList.contains('squeeze-active')) return;
  viewport.classList.remove('squeeze-active');
  video.removeAttribute('style');
  slot.removeAttribute('style');
  log('Program returned to full view');
}

function hideOverlayControls() {
  viewport.classList.remove('screensaver-active', 'in-scene-active');
  if (document.activeElement === dismiss) {
    const previous = overlay.returnFocus;
    const canRestore = controls.includes(previous) && previous !== dismiss && !previous.hidden && !previous.disabled;
    (canRestore ? previous : play).focus();
  }
  dismiss.hidden = true;
}

function removeOverlay() {
  if (!overlay) return;
  clearTimeout(overlay.timer);
  overlay.frame.remove();
  restoreLayout();
  hideOverlayControls();
  overlay = undefined;
  queueMicrotask(updateTimeline);
}

function failOverlay(reason) {
  if (overlay.placement === screensaverPlacement) screensaverRequested = false;
  log(reason + (video.paused ? ' · playback stays paused' : ' · media continues'));
  removeOverlay();
}

function waitFor(type, args, phase) {
  clearTimeout(overlay.timer);
  overlay.phase = phase;
  overlay.replyTo = send(type, args);
  overlay.timer = setTimeout(() => failOverlay(type + ' timed out'), handshakeTimeout);
}

function getSqueezebackLayout() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const videoWidth = Math.floor(width * .72);
  return {
    mediaDimensions: { x: 0, y: 0, width: videoWidth, height: Math.floor(videoWidth * 9 / 16) },
    creativeDimensions: { x: 0, y: 0, width, height },
  };
}

function beginOverlay(placement) {
  const frame = document.createElement('iframe');
  frame.title = 'SIMID 1.2 ' + placement.name.toLowerCase() + ' creative';
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.referrerPolicy = 'origin';
  frame.tabIndex = -1;
  frame.style.visibility = 'hidden';
  frame.src = placement.creative + (get('timeout').checked ? '?timeout' : '');
  overlay = {
    frame, placement, phase: 'create', nextId: 0, lastId: -1,
    resize: placement === session.squeezeback ? getSqueezebackLayout() : undefined,
    timer: setTimeout(() => failOverlay('createSession timed out'), handshakeTimeout),
  };
  slot.append(frame);
  log(placement.name + ' window opened');
}

function endOverlay(code, reason) {
  if (!overlay || overlay.phase === 'stop') return;
  log(reason);
  if (overlay.phase !== 'visible') {
    removeOverlay();
    return;
  }
  overlay.frame.style.visibility = 'hidden';
  restoreLayout();
  hideOverlayControls();
  waitFor('SIMID:Player:adStopped', { code }, 'stop');
}

function showOverlay() {
  overlay.phase = 'visible';
  overlay.replyTo = undefined;
  overlay.returnFocus = document.activeElement;
  overlay.frame.style.visibility = 'visible';
  viewport.classList.toggle('screensaver-active', overlay.placement === screensaverPlacement);
  viewport.classList.toggle('in-scene-active', overlay.placement === session.inScene);
  dismiss.textContent = 'Dismiss ' + overlay.placement.name.toLowerCase();
  dismiss.hidden = false;
  if (overlay.placement === screensaverPlacement) dismiss.focus();
  log('SIMID Player:startCreative resolved · ' + overlay.placement.name.toLowerCase() + ' visible');
}

function handleResize(message) {
  const requested = message.args;
  const layout = overlay.resize;
  const fields = ['x', 'y', 'width', 'height'];
  const matches = (a, b) => fields.every(field => a?.[field] === b?.[field]);
  const valid = overlay.phase === 'resize' && layout &&
    matches(requested?.mediaDimensions, layout.mediaDimensions) &&
    matches(requested?.creativeDimensions, layout.creativeDimensions) &&
    matches(getSqueezebackLayout().creativeDimensions, layout.creativeDimensions);

  if (!valid) {
    send('reject', { messageId: message.messageId, value: { message: 'This layout is unavailable' } });
    if (overlay.phase === 'resize') failOverlay('Squeezeback resize declined');
    return;
  }

  video.style.width = layout.mediaDimensions.width + 'px';
  video.style.height = layout.mediaDimensions.height + 'px';
  slot.style.width = layout.creativeDimensions.width + 'px';
  slot.style.height = layout.creativeDimensions.height + 'px';
  viewport.classList.add('squeeze-active');
  clearTimeout(overlay.timer);
  send('resolve', { messageId: message.messageId });
  log('SIMID Creative:requestResize resolved');
  showOverlay();
}

new ResizeObserver(() => {
  if (!viewport.classList.contains('squeeze-active')) return;
  const { width, height } = overlay.resize.creativeDimensions;
  if (viewport.clientWidth !== width || viewport.clientHeight !== height) {
    endOverlay(3, 'Squeezeback closed after viewport resize');
  }
}).observe(viewport);

window.addEventListener('message', event => {
  const message = readMessage(event);
  if (!message) return;

  if (overlay.phase === 'create') {
    if (message.type !== 'createSession' || message.messageId !== 0 || !message.sessionId) return;
    overlay.lastId = 0;
    overlay.sessionId = message.sessionId;
    send('resolve', { messageId: message.messageId });
    log('SIMID createSession resolved');
    waitFor('SIMID:Player:init', {
      environmentData: {
        videoDimensions: { x: 0, y: 0, width: video.clientWidth, height: video.clientHeight },
        creativeDimensions: { x: -1, y: -1, width: -1, height: -1 },
        fullscreen: Boolean(document.fullscreenElement),
        fullscreenAllowed: false,
        variableDurationAllowed: false,
        skippableState: 'notSkippable',
        version: '1.2',
        muted: video.muted,
        volume: video.volume,
        navigationSupport: 'notSupported',
        closeButtonSupport: 'playerHandles',
        nonlinearDuration: overlay.placement === pausePlacement || overlay.placement === screensaverPlacement ? undefined :
          overlay.placement.end - overlay.placement.start,
      },
      creativeData: {
        adParameters: JSON.stringify({
          pauseAd: overlay.placement === pausePlacement,
          screensaver: overlay.placement === screensaverPlacement,
          inScene: overlay.placement === session.inScene,
          resize: overlay.resize,
        }),
      },
    }, 'init');
    return;
  }

  if (message.sessionId !== overlay.sessionId) return;
  if (message.type === 'SIMID:Creative:requestResize') {
    overlay.lastId = message.messageId;
    handleResize(message);
    return;
  }
  if (!['init', 'start', 'stop'].includes(overlay.phase) ||
      message.args?.messageId !== overlay.replyTo || !['resolve', 'reject'].includes(message.type)) return;
  overlay.lastId = message.messageId;
  clearTimeout(overlay.timer);
  if (message.type === 'reject') {
    failOverlay('Creative rejected ' + overlay.phase);
  } else if (overlay.phase === 'init') {
    log('SIMID Player:init resolved');
    waitFor('SIMID:Player:startCreative', {}, 'start');
  } else if (overlay.phase === 'start') {
    if (overlay.resize) {
      overlay.phase = 'resize';
      overlay.timer = setTimeout(() => failOverlay('Squeezeback resize timed out'), handshakeTimeout);
    } else {
      showOverlay();
    }
  } else if (overlay.phase === 'stop') {
    log('SIMID Player:adStopped resolved');
    removeOverlay();
  }
});

const timeLabel = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
const within = (time, range) => time >= range.start && time < range.end;
function canShowScreensaver() {
  return session && !play.disabled && video.paused && !video.ended && !video.error &&
    !video.seeking && !document.hidden && !within(video.currentTime, session.adBreak);
}

function restartIdleTimer() {
  clearTimeout(idleTimer);
  if (!canShowScreensaver() || screensaverRequested) return;
  idleTimer = setTimeout(() => {
    if (!canShowScreensaver()) return;
    screensaverRequested = true;
    updateTimeline();
  }, screensaverDelay);
}

function dismissScreensaver() {
  screensaverRequested = false;
  if (overlay?.placement === screensaverPlacement) endOverlay(1, 'Screensaver dismissed by viewer');
  restartIdleTimer();
}

function updateTimeline() {
  if (!session) return;
  const time = video.currentTime;
  get('time').textContent = timeLabel(time);
  get('playhead').style.left = Math.min(100, time / session.duration * 100) + '%';
  const ad = within(time, session.adBreak);
  if (ad !== inBreak) {
    inBreak = ad;
    get('break-label').hidden = !ad;
    if (!video.paused) get('status').textContent = ad ? 'Playing · stitched ad' : 'Playing · program';
    log(ad ? 'Entered stitched linear ad break' : 'Returned to program');
  }

  const timedPlacement = video.ended ? undefined :
    [session.overlay, session.squeezeback, session.inScene].find(range => within(time, range));
  if (!timedPlacement) attempted = undefined;

  const canShowPause = video.paused && hasPlayed && !ad && !video.ended && !video.error;
  if (!canShowScreensaver()) screensaverRequested = false;
  const placement = screensaverRequested ? screensaverPlacement :
    canShowPause ? pausePlacement : video.paused ? undefined : timedPlacement;
  if (overlay && placement !== overlay.placement) {
    const previous = overlay.placement;
    const reason = previous === pausePlacement && !video.paused ?
      'Pause ad closed on playback resume' : previous.name + ' window closed';
    endOverlay(time >= previous.end ? 5 : 3, reason);
  } else if (placement && (hasPlayed || placement === screensaverPlacement) && !overlay && !video.seeking) {
    if (placement === screensaverPlacement) {
      beginOverlay(placement);
      return;
    }
    if (placement === pausePlacement) {
      if (pauseAttempted) return;
      pauseAttempted = true;
    } else {
      if (attempted === placement) return;
      attempted = placement;
    }
    beginOverlay(placement);
  }
}

function togglePlayback() {
  if (play.disabled) return;
  if (video.paused) {
    video.play().catch(error => {
      get('status').textContent = 'Playback unavailable';
      log(error.message);
    });
  } else {
    video.pause();
  }
}

function seek(delta) {
  if (session && Number.isFinite(video.duration)) {
    video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + delta));
  }
}
function setDiagnostics(open) {
  panel.hidden = !open;
  diagnostics.setAttribute('aria-expanded', String(open));
  if (!open) diagnostics.focus();
}

play.addEventListener('click', togglePlayback);
get('back').addEventListener('click', () => seek(-5));
get('forward').addEventListener('click', () => seek(5));
dismiss.addEventListener('click', () => {
  if (overlay?.placement === screensaverPlacement) dismissScreensaver();
  else if (overlay) endOverlay(1, overlay.placement.name + ' dismissed by viewer');
});
diagnostics.addEventListener('click', () => setDiagnostics(panel.hidden));
get('home').addEventListener('click', () => location.assign('/home'));
video.addEventListener('play', () => {
  hasPlayed = true;
  pauseAttempted = false;
  screensaverRequested = false;
  restartIdleTimer();
  get('start-card').hidden = true;
  play.textContent = 'Pause';
  get('status').textContent = within(video.currentTime, session.adBreak) ? 'Playing · stitched ad' : 'Playing · program';
  updateTimeline();
});
video.addEventListener('pause', () => {
  play.textContent = 'Play';
  if (hasPlayed && !video.error) get('status').textContent = 'Paused';
  restartIdleTimer();
  updateTimeline();
});
video.addEventListener('ended', () => {
  play.textContent = 'Replay';
  get('status').textContent = 'Program ended';
  restartIdleTimer();
});
for (const event of ['timeupdate', 'seeked', 'ended']) {
  video.addEventListener(event, updateTimeline);
}

for (const event of ['seeking', 'seeked']) video.addEventListener(event, restartIdleTimer);
document.addEventListener('pointerdown', restartIdleTimer);
document.addEventListener('visibilitychange', () => {
  updateTimeline();
  restartIdleTimer();
});

document.addEventListener('keyup', event => {
  if (event.key === screensaverDismissKey) screensaverDismissKey = undefined;
});
window.addEventListener('blur', () => { screensaverDismissKey = undefined; });

document.addEventListener('keydown', event => {
  if (event.repeat && event.key === screensaverDismissKey) {
    event.preventDefault();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const remoteInput = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter',
    'Escape', 'Backspace', 'BrowserBack', ' ', 'MediaPlayPause'];
  if (screensaverRequested && remoteInput.includes(event.key)) {
    screensaverDismissKey = event.key;
    event.preventDefault();
    dismissScreensaver();
    return;
  }
  if (!event.repeat) restartIdleTimer();
  if (event.key === 'Enter' && event.target === get('timeout')) {
    event.preventDefault();
    event.target.click();
    return;
  }
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape', 'Backspace', 'BrowserBack', ' ', 'MediaPlayPause'];
  if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === ' ' && event.target instanceof HTMLInputElement) return;
  event.preventDefault();

  if (['Escape', 'Backspace', 'BrowserBack'].includes(event.key)) {
    if (overlay?.phase === 'visible') endOverlay(1, overlay.placement.name + ' dismissed by viewer');
    else if (!panel.hidden) setDiagnostics(false);
    else video.pause();
  } else if (event.key === ' ' || event.key === 'MediaPlayPause') {
    togglePlayback();
  } else if (event.key === 'ArrowDown' && !panel.hidden && event.target !== get('timeout')) {
    get('timeout').focus();
  } else if (event.key === 'ArrowUp' && event.target === get('timeout')) {
    diagnostics.focus();
  } else {
    const available = controls.filter(button => !button.disabled && !button.hidden);
    const current = available.indexOf(document.activeElement);
    const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    const index = current < 0 ? available.indexOf(play) : current + step;
    available[Math.max(0, Math.min(available.length - 1, index))]?.focus();
  }
});

function streamError(message) {
  get('status').textContent = 'Stream unavailable';
  log(message);
  play.disabled = true;
}

async function initialize() {
  const response = await fetch('/api/session');
  if (!response.ok) throw new Error('Could not create an SSAI session.');
  session = await response.json();
  for (const [id, range] of [['break-marker', session.adBreak], ['overlay-marker', session.overlay], ['squeezeback-marker', session.squeezeback], ['in-scene-marker', session.inScene.placement]]) {
    get(id).style.left = range.start / session.duration * 100 + '%';
    get(id).style.width = (range.end - range.start) / session.duration * 100 + '%';
  }
  get('duration').textContent = timeLabel(session.duration);
  video.addEventListener('loadedmetadata', () => {
    for (const id of ['play', 'back', 'forward']) get(id).disabled = false;
    get('status').textContent = 'HLS ready · press Enter';
    play.focus();
    log('Single stitched HLS stream loaded');
    restartIdleTimer();
  }, { once: true });
  video.addEventListener('error', () => streamError(video.error?.message || 'Media error'));
  if (window.Hls?.isSupported()) {
    const hls = new Hls();
    hls.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) streamError(data.details);
    });
    hls.loadSource(session.playlist);
    hls.attachMedia(video);
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = session.playlist;
  } else {
    throw new Error('This browser needs HLS or Media Source Extensions support.');
  }
}

initialize().catch(error => streamError(error.message));
