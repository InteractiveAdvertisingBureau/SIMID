'use strict';

const get = id => document.getElementById(id);
const home = get('home-view');
const program = get('program');
const sponsored = get('sponsored');
const offer = get('offer-view');
const back = get('back-home');
const onOfferPage = location.pathname !== '/home';
let impressionSent = false;

function localUrl(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) throw new Error('Missing local asset URL.');
  const url = new URL(value, location.origin);
  if (url.origin !== location.origin) throw new Error('Expected a local demo URL.');
  return url;
}

function track(value) {
  const url = localUrl(value);
  if (!['/native-track/impression', '/native-track/click'].includes(url.pathname)) return;
  fetch(url, { keepalive: true }).catch(() => {});
}

async function readNativeAd() {
  const response = await fetch('/fixtures/native-menu.json');
  if (!response.ok) throw new Error('The Menu ad fixture is unavailable.');
  const fixture = await response.json();
  const impression = fixture.request.imp[0];
  const request = JSON.parse(impression.native.request);
  const bid = fixture.response.seatbid[0].bid[0];
  const ad = JSON.parse(bid.adm);
  if (fixture.request.id !== fixture.response.id || bid.impid !== impression.id ||
      request.ver !== '1.2' || ad.ver !== '1.2' || request.plcmttype !== 1) {
    throw new Error('The response does not match the Native Menu tile request.');
  }

  const responseAssets = new Map(ad.assets.map(asset => [asset.id, asset]));
  const find = type => responseAssets.get(request.assets.find(asset => asset[type])?.id)?.[type];
  const title = find('title')?.text;
  const image = find('img');
  const description = find('data')?.value ?? '';
  const link = localUrl(ad.link?.url);
  if (!title || !image || link.pathname !== '/home/trail-club') throw new Error('The Menu tile is incomplete.');
  return { ad, title, image, description, link };
}

async function initialize() {
  if (onOfferPage) {
    home.hidden = true;
    offer.hidden = false;
    get('offer-description').textContent = 'Explore outdoor routes from Trail Club, the sponsor of the Menu tile.';
    back.focus();
    return;
  }

  program.focus();
  const { ad, title, image, description, link } = await readNativeAd();
  const img = get('ad-image');
  img.width = image.w;
  img.height = image.h;
  img.src = localUrl(image.url);
  get('ad-title').textContent = title;
  get('ad-description').textContent = description;
  sponsored.href = link;
  sponsored.addEventListener('click', () => {
    for (const url of ad.link.clicktrackers ?? []) track(url);
  });
  sponsored.hidden = false;
  if (location.hash === '#sponsored') sponsored.focus();

  const observer = new IntersectionObserver(entries => {
    if (impressionSent || document.hidden || !entries.some(entry => entry.isIntersecting)) return;
    impressionSent = true;
    for (const tracker of ad.eventtrackers ?? []) {
      if (tracker.event === 1 && tracker.method === 1) track(tracker.url);
    }
    observer.disconnect();
  });
  observer.observe(sponsored);
}

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (onOfferPage && ['Escape', 'Backspace', 'BrowserBack'].includes(event.key)) {
    event.preventDefault();
    back.click();
  } else if (!onOfferPage && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    if (event.key === 'ArrowLeft') program.focus();
    else if (!sponsored.hidden) sponsored.focus();
  }
});

initialize().catch(error => { get('home-status').textContent = error.message; });
