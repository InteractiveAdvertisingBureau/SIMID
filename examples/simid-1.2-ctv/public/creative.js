'use strict';

const params = new URLSearchParams(location.search);
if (!params.has('timeout')) {
  const playerOrigin = new URL(document.referrer).origin;
  const sessionId = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  let nextId = 0;
  let lastId = -1;
  let resize;
  let pauseAd;
  let isScreensaver;
  let isInScene;
  let resizeMessageId;
  const overlay = document.querySelector('#overlay');
  const pause = document.querySelector('#pause-ad');
  const screensaver = document.querySelector('#screensaver');
  const inScene = document.querySelector('#in-scene');
  const squeezeback = document.querySelector('#squeezeback');

  function send(type, args = {}) {
    const messageId = nextId++;
    window.parent.postMessage(JSON.stringify({
      sessionId, messageId, timestamp: Date.now(), type, args,
    }), playerOrigin);
    return messageId;
  }

  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== playerOrigin || typeof event.data !== 'string') return;
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (message?.sessionId !== sessionId || !Number.isInteger(message.messageId) || message.messageId <= lastId) return;
    lastId = message.messageId;
    const reply = { messageId: message.messageId };

    if (message.type === 'SIMID:Player:init') {
      if (message.args?.environmentData?.version !== '1.2') {
        send('reject', { ...reply, value: { errorCode: 1103, message: 'Expected SIMID 1.2' } });
        return;
      }
      try {
        const params = JSON.parse(message.args.creativeData.adParameters);
        resize = params.resize;
        pauseAd = params.pauseAd;
        isScreensaver = params.screensaver;
        isInScene = params.inScene;
        send('resolve', reply);
      } catch {
        send('reject', { ...reply, value: { message: 'Invalid ad parameters' } });
      }
    } else if (message.type === 'SIMID:Player:startCreative') {
      send('resolve', reply);
      if (resize) resizeMessageId = send('SIMID:Creative:requestResize', resize);
      else (isScreensaver ? screensaver : pauseAd ? pause : isInScene ? inScene : overlay).hidden = false;
    } else if (message.type === 'resolve' && resizeMessageId !== undefined &&
               message.args?.messageId === resizeMessageId) {
      squeezeback.style.setProperty('--video-width', resize.mediaDimensions.width + 'px');
      squeezeback.style.setProperty('--video-height', resize.mediaDimensions.height + 'px');
      squeezeback.hidden = false;
      resizeMessageId = undefined;
    } else if (message.type === 'SIMID:Player:adStopped') {
      overlay.hidden = true;
      pause.hidden = true;
      screensaver.hidden = true;
      inScene.hidden = true;
      squeezeback.hidden = true;
      send('resolve', reply);
    }
  });
  send('createSession');
}
