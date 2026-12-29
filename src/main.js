import './style.css';
import './notebook.css';
import { setupSearch } from './search.js';
import { rooms } from './gallery.js';
import { icon } from './icons.js';

const el = id => document.getElementById(id);
const pad = value => String(value).padStart(2, '0');
const clock = seconds => pad(Math.floor(seconds / 60)) + ':' + pad(Math.floor(seconds) % 60);
const stage = el('stage');
const canvas = el('film');
const context = canvas.getContext('2d', { alpha: false });
const range = el('range');
const screen = el('screen');
const strip = el('strip');
const play = el('play');
const timeline = el('time');
const modes = [...document.querySelectorAll('[data-mode]')];
const fps = 25;
const items = rooms.flatMap(room => room.shots.map(([id, name, frames]) => ({
  id: room.key + '-' + id,
  room, name, frames,
  mode: frames ? id : 'still',
  path: './media/' + room.key + '-' + id,
  revision: room.key === 'hall' ? '?v=overlay-ssr-off' : '',
})));
let active, frameList, video, videoFrame, split = 50, speed = 1;
let dragging = false, seeking = false, resume = false, savedSplit = 50;
let loadingTimer, touchOrigin, preview, preferredQuality;
const quality = el('quality');
function pickQuality() {
  if (preferredQuality) return preferredQuality;
  const net = navigator.connection;
  const slow = net?.saveData || net?.downlink < 8 || /2g|3g/.test(net?.effectiveType);
  return slow || matchMedia('(max-width: 720px)').matches ? 'sd' : 'hd';
}
const lastImage = new Map();

document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
setupSearch();
document.querySelector('.writing-link').onclick = () => video?.pause();
el('about').onclick = () => { video?.pause(); el('info').showModal(); };
el('info').onclick = event => {
  if (event.target !== el('info')) return;
  const rect = el('info').getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) el('info').close();
};
function applyTheme(dark) {
  document.documentElement.dataset.skin = dark ? 'dark' : 'paper';
  el('theme').innerHTML = icon(dark ? 'sun' : 'moon');
  el('theme').title = dark ? '切换至浅色' : '切换至深色';
  el('theme').setAttribute('aria-label', el('theme').title);
  document.querySelector('meta[name=theme-color]').content = dark ? '#191a19' : '#f8f7f2';
}
applyTheme(document.documentElement.dataset.skin === 'dark');
el('theme').onclick = () => {
  applyTheme(document.documentElement.dataset.skin !== 'dark');
  try { localStorage.setItem('zoe-skin', document.documentElement.dataset.skin); } catch {}
};

function drawPair(source, width, height) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const cut = Math.round(width * split / 100);
  if (cut) context.drawImage(source, 0, 0, cut, height, 0, 0, cut, height);
  if (cut < width) context.drawImage(source, cut, height, width - cut, height, cut, 0, width - cut, height);
  canvas.hidden = false;
}
function draw(source) {
  if (source !== video || source.readyState < 2 || source.seeking || !source.videoWidth) return;
  preview = null;
  drawPair(source, source.videoWidth, source.videoHeight / 2);
  if (!seeking) setTime(Math.min(active.frames - 1, Math.round(source.currentTime * fps)));
}
function setSplit(n) {
  split = Math.max(0, Math.min(100, n));
  stage.style.setProperty('--cut', split + '%');
  range.setAttribute('aria-valuenow', Math.round(split));
  range.setAttribute('aria-valuetext', el('rasterLabel').textContent + ' ' + Math.round(split) + '%，光线追踪 ' + (100 - Math.round(split)) + '%');
  stage.classList.toggle('single', split === 0 || split === 100);
  el('off').setAttribute('aria-pressed', split === 100);
  el('on').setAttribute('aria-pressed', split === 0);
  if (preview) drawPair(preview, preview.naturalWidth, preview.naturalHeight / 2);
  else if (video) draw(video);
}
function solo(position) {
  if (split > 0 && split < 100) savedSplit = split;
  setSplit(split === position ? savedSplit : position);
}
el('off').onclick = () => solo(100);
el('on').onclick = () => solo(0);
function move(event) {
  const rect = stage.getBoundingClientRect();
  setSplit((event.clientX - rect.left) / rect.width * 100);
}
range.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  range.setPointerCapture(event.pointerId);
  dragging = true;
  range.classList.add('dragging');
  if (event.pointerType === 'touch') touchOrigin = { x: event.clientX, y: event.clientY };
  else move(event);
};
// Consume horizontal swipes so a fling cannot swallow the next tap. Keep vertical page scrolling native.
range.addEventListener('touchmove', event => {
  if (!touchOrigin || event.touches.length !== 1 || !event.cancelable) return;
  const point = event.touches[0];
  if (Math.abs(point.clientX - touchOrigin.x) > Math.abs(point.clientY - touchOrigin.y)) event.preventDefault();
}, { passive: false });
range.onpointermove = event => {
  if (!dragging || !event.isPrimary) return;
  if (touchOrigin && Math.abs(event.clientX - touchOrigin.x) < Math.abs(event.clientY - touchOrigin.y)) return;
  move(event);
};
range.onpointerup = event => { if (dragging && event.isPrimary) move(event); };
range.onlostpointercapture = () => {
  touchOrigin = null;
  dragging = false;
  range.classList.remove('dragging');
};
range.ondblclick = () => setSplit(50);
range.onkeydown = event => {
  const step = event.shiftKey ? 10 : 2;
  const position = { ArrowLeft: split - step, ArrowRight: split + step, ArrowUp: split + step,
    ArrowDown: split - step, Home: 0, End: 100, Enter: 50 }[event.key];
  if (position === undefined) return;
  event.preventDefault();
  event.stopPropagation();
  setSplit(position);
};

function showMessage(label = '', retry = false) {
  clearTimeout(loadingTimer);
  el('message').textContent = label;
  el('message').hidden = !label;
  el('retry').hidden = !retry;
}
function delayedLoad() {
  clearTimeout(loadingTimer);
  loadingTimer = setTimeout(() => showMessage('加载中…'), 420);
}
function loadPreview(item) {
  const img = new Image();
  img.fetchPriority = 'high';
  img.onload = () => {
    if (active !== item || el('photos').childElementCount || !canvas.hidden) return;
    preview = img;
    drawPair(img, img.naturalWidth, img.naturalHeight / 2);
    if (!el('retry').hidden || (video && !video.paused)) return;
    showMessage();
  };
  img.src = item.path + '-preview.webp' + item.revision;
}

async function loadPhotos(item) {
  const photos = ['rt', 'raster'].map(kind => {
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.className = kind;
    img.fetchPriority = 'auto';
    img.src = item.path + '-' + kind + '.webp' + (kind === 'raster' ? item.revision : '');
    return img;
  });
  try {
    await Promise.all(photos.map(img => img.decode()));
    if (active !== item || (video && (video.readyState >= 2 || !video.paused))) return;
    el('photos').replaceChildren(...photos);
    preview = null;
    canvas.hidden = true;
    if (!video || (!video.error && video.paused)) showMessage();
  } catch {
    if (active === item && !video) showMessage('画面暂时未加载', true);
  }
}

function setTime(frame) {
  timeline.value = frame;
  timeline.style.setProperty('--played', (100 * frame / (active.frames - 1)) + '%');
  el('current').textContent = clock(frame === active.frames - 1 ? Math.round(active.frames / fps) : frame / fps);
  timeline.setAttribute('aria-valuetext', el('current').textContent + '，第 ' + (frame + 1) + ' 帧');
}
function playIcon(playing) {
  play.innerHTML = icon(playing ? 'pause' : 'play');
  play.title = playing ? '暂停' : '播放';
  play.setAttribute('aria-label', play.title);
}
function stopMedia() {
  if (!video) return;
  const previous = video;
  video = null;
  if (previous.cancelVideoFrameCallback) previous.cancelVideoFrameCallback(videoFrame);
  else cancelAnimationFrame(videoFrame);
  previous.pause();
  previous.removeAttribute('src');
  previous.load();
  seeking = resume = false;
}
function startPlayback() {
  const source = video;
  if (!source) return;
  if (source.ended || source.currentTime >= (active.frames - 1) / fps) source.currentTime = 0;
  source.play().catch(error => {
    if (source !== video || error.name === 'AbortError') return;
    showMessage(error.name === 'NotAllowedError' ? '点击播放开始对比' : '暂时无法播放此视频', true);
    playIcon(false);
  });
}
function prepareVideo(item, autoplay, startFrame = null) {
  const source = document.createElement('video');
  video = source;
  source.muted = true;
  source.playsInline = true;
  source.preload = autoplay || startFrame !== null ? 'auto' : 'none';
  source.playbackRate = speed;
  timeline.max = item.frames - 1;
  setTime(startFrame ?? 0);
  el('duration').textContent = clock(Math.round(item.frames / fps));
  playIcon(false);
  // One decoded frame contains both views, vertically stacked in the same timebase.
  function present() {
    if (video !== source) return;
    draw(source);
    if (source.requestVideoFrameCallback) videoFrame = source.requestVideoFrameCallback(present);
    else if (!source.paused) videoFrame = requestAnimationFrame(present);
  }
  source.onplay = () => {
    if (video !== source) return;
    playIcon(true);
    if (!source.requestVideoFrameCallback) {
      cancelAnimationFrame(videoFrame);
      present();
    }
  };
  source.onwaiting = () => { if (video === source && !seeking) delayedLoad(); };
  source.onplaying = () => { if (video === source) showMessage(); };
  source.onpause = () => { if (video === source) { playIcon(false); draw(source); } };
  source.onloadeddata = source.onseeked = () => {
    if (video !== source) return;
    showMessage();
    draw(source);
  };
  source.onended = () => { if (video === source) setTime(item.frames - 1); };
  source.onerror = () => { if (video === source) showMessage('暂时无法播放此视频', true); };
  const tier = pickQuality();
  quality.textContent = tier === 'sd' ? '流畅' : '高清';
  quality.title = tier === 'sd' ? '切换至高清 · 1440 × 784' : '切换至流畅 · 720 × 392';
  quality.setAttribute('aria-label', '当前为' + quality.textContent + '，' + quality.title);
  source.src = item.path + (tier === 'sd' ? '-sd.mp4' : '.mp4') + item.revision;
  if (startFrame) source.currentTime = (startFrame + 0.1) / fps;
  if (source.requestVideoFrameCallback) videoFrame = source.requestVideoFrameCallback(present);
  if (autoplay) startPlayback();
}
quality.onclick = () => {
  if (!video) return;
  const frame = Number(timeline.value);
  const playing = !video.paused;
  preferredQuality = quality.textContent === '高清' ? 'sd' : 'hd';
  stopMedia();
  showMessage();
  if (frame || playing) delayedLoad();
  prepareVideo(active, playing, frame);
};
play.onclick = () => {
  if (!video) return;
  if (video.paused) {
    if (video.readyState < 2) delayedLoad();
    startPlayback();
  } else video.pause();
};
timeline.onpointerdown = () => {
  if (!video) return;
  resume = !video.paused;
  seeking = true;
  video.pause();
};
timeline.oninput = () => {
  if (!video) return;
  const frame = Number(timeline.value);
  setTime(frame);
  video.preload = 'auto';
  video.currentTime = (frame + 0.1) / fps;
};
function endSeek() {
  if (!seeking) return;
  seeking = false;
  if (resume) startPlayback();
  resume = false;
}
window.addEventListener('pointerup', endSeek);
window.addEventListener('pointercancel', endSeek);
el('speed').onclick = () => {
  speed = speed === 1 ? 0.5 : speed === 0.5 ? 1.5 : 1;
  el('speed').textContent = speed + '×';
  if (video) video.playbackRate = speed;
};
document.addEventListener('visibilitychange', () => { if (document.hidden) video?.pause(); });

function inRoom(room, mode) {
  if (mode === 'still' && lastImage.has(room.key)) return lastImage.get(room.key);
  return items.find(item => item.room === room && item.mode === mode);
}
for (const room of rooms) {
  const button = document.createElement('button');
  button.dataset.room = room.key;
  button.innerHTML = icon(room.icon) + room.name;
  button.onclick = () => {
    const target = inRoom(room, active.mode) || inRoom(room, 'still');
    if (active !== target) choose(target, !!target.frames);
  };
  el('rooms').append(button);
}
for (const button of modes) {
  button.onclick = () => {
    if (button.dataset.mode !== active.mode) choose(inRoom(active.room, button.dataset.mode), true);
  };
}

function renderStrip() {
  const list = items.filter(item => item.mode === active.mode && (active.frames || item.room === active.room));
  if (list[0] !== frameList?.[0]) {
    strip.replaceChildren();
    strip.classList.toggle('clips', !!active.frames);
    list.forEach((item, i) => {
      const button = document.createElement('button');
      const label = item.frames ? item.room.name + ' · ' + item.name : pad(i + 1) + ' · ' + item.name;
      button.setAttribute('aria-label', label);
      button.title = label;
      button.innerHTML = '<img alt="" draggable="false" src="' + item.path + '-thumb.webp">';
      if (item.frames) {
        button.innerHTML += '<span>' + icon('play') + item.room.name + '</span><small>' +
          clock(Math.round(item.frames / fps)) + '</small>';
      }
      button.onclick = () => { if (active !== item) choose(item, !!item.frames); };
      strip.append(button);
    });
    frameList = list;
    strip.scrollLeft = 0;
  }
  const index = frameList.indexOf(active);
  [...strip.children].forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  const current = strip.children[index];
  const left = current.offsetLeft;
  const right = left + current.offsetWidth;
  if (left < strip.scrollLeft + 5 || right > strip.scrollLeft + strip.clientWidth - 5) {
    strip.scrollLeft = left - (strip.clientWidth - current.offsetWidth) / 2;
  }
  el('number').textContent = pad(index + 1) + ' / ' + pad(frameList.length);
}

function choose(item, autoplay = false, keepHash = false) {
  stopMedia();
  showMessage();
  active = item;
  preview = null;
  canvas.hidden = true;
  el('photos').replaceChildren();
  if (!item.frames) lastImage.set(item.room.key, item);
  el('caption').hidden = !!item.frames;
  el('player').hidden = !item.frames;
  el('shot').textContent = item.name;
  el('rasterLabel').innerHTML = item.room.key === 'hall' ? '光栅化 · <span>Overlay </span>SSR 关' : '光栅化';
  el('detail').textContent = item.frames ? item.name + ' · 25 fps' : item.room.description;
  screen.setAttribute('aria-label', item.room.name + '，' + item.name);
  for (const button of el('rooms').children) {
    button.setAttribute('aria-pressed', button.dataset.room === item.room.key);
  }
  for (const button of modes) {
    button.hidden = !inRoom(item.room, button.dataset.mode);
    button.setAttribute('aria-pressed', button.dataset.mode === item.mode);
  }
  document.title = 'Zoe · 移动端光线追踪 · ' + item.room.name;
  const hash = item === items[0] ? '' : '#' + item.id;
  if (!keepHash && location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  setSplit(split === 0 || split === 100 ? savedSplit : split);
  delayedLoad();
  loadPreview(item);
  if (item.frames) prepareVideo(item, autoplay);
  if (!autoplay || !item.frames) loadPhotos(item);
  renderStrip();
}
function advance(step) {
  const index = (frameList.indexOf(active) + step + frameList.length) % frameList.length;
  choose(frameList[index], !!active.frames);
}
el('next').onclick = () => advance(1);
el('prev').onclick = () => advance(-1);
el('retry').onclick = () => choose(active, !!active.frames);

function updateScreen() {
  const expanded = document.fullscreenElement === screen || screen.classList.contains('wide');
  const button = el('expand');
  button.innerHTML = icon(expanded ? 'collapse' : 'expand');
  button.title = expanded ? '退出全屏' : '全屏查看';
  button.setAttribute('aria-label', button.title);
  document.body.classList.toggle('immersive', expanded);
}
el('expand').onclick = async () => {
  if (document.fullscreenElement === screen) await document.exitFullscreen();
  else if (screen.classList.contains('wide')) screen.classList.remove('wide');
  else {
    try { await screen.requestFullscreen(); }
    catch { screen.classList.add('wide'); }
  }
  updateScreen();
};
document.addEventListener('fullscreenchange', updateScreen);
document.addEventListener('keydown', event => {
  if (el('info').open || event.ctrlKey || event.altKey || event.metaKey || event.target.closest('input, #articles')) return;
  if (screen.getBoundingClientRect().bottom < 0) return;
  if (event.key === 'Escape' && screen.classList.contains('wide')) el('expand').click();
  if (event.key === 'ArrowRight') advance(1);
  if (event.key === 'ArrowLeft') advance(-1);
  if (event.code === 'Space' && video && !event.target.closest('button, a')) {
    event.preventDefault();
    play.click();
  }
});
function followLink() {
  if (location.hash === '#articles' || location.hash === '#top') {
    if (!active) choose(items[0], false, true);
    if (location.hash === '#articles') {
      video?.pause();
      document.title = 'Zoe · 渲染学习笔记';
    } else {
      document.title = 'Zoe · 移动端光线追踪 · ' + active.room.name;
    }
    return;
  }
  const chosen = items.find(item => item.id === location.hash.slice(1)) || items[0];
  if (chosen !== active) choose(chosen);
  else document.title = 'Zoe · 移动端光线追踪 · ' + active.room.name;
}
window.addEventListener('hashchange', followLink);
setSplit(50);
followLink();
