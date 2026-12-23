// One local movie per mode. Choosing a built-in loop or a photo keeps that file available.
import * as db from './store.js';
import {clip} from './studio-core.js';

export const scenes = Object.freeze({aurora:'Aurora', afterglow:'Afterglow', silk:'Silk'});
const $ = selector => document.querySelector(selector);
export const sceneButton = id => '<button type="button" data-loop="'+id+'" aria-pressed="false"><img src="assets/live/'+id+'.jpg" alt=""><span>'+scenes[id]+'</span></button>';

export function renderLivePanel(el) {
  el.innerHTML = `
    <div class="live-head"><span class="s-title" id="liveMode">Live wallpaper</span>
      <button type="button" id="liveOff" class="live-link">Use photo</button></div>
    <div class="live-grid">${Object.keys(scenes).map(sceneButton).join('')}</div>
    <div class="live-local">
      <input type="file" id="liveFile" accept="video/mp4,video/webm" hidden>
      <button type="button" id="liveChoose" class="btn sm ghost">Choose video</button>
      <button type="button" id="liveSaved" class="live-link" hidden></button>
      <button type="button" id="liveRemove" class="live-link" hidden>Remove</button>
      <small id="liveFormats">MP4 or WebM</small>
    </div>
    <div class="live-controls" id="liveControls" hidden>
      <button type="button" id="livePause" class="btn sm ghost">Pause</button>
      <label for="liveRate">Speed</label>
      <input id="liveRate" type="range" min="0.5" max="2" step="0.1" value="1">
      <output for="liveRate" id="liveSpeed">1×</output>
    </div>
    <div class="s-hint" role="status" id="liveStatus"></div>`;
}

// A string was the local filename in Glass 2.0.x. Only known sources can set video.src.
export function playback(value) {
  const prev = typeof value === 'string' ? {source:'local', name:value} : value || {};
  const name = typeof prev.name === 'string' ? prev.name : '';
  const source = typeof prev.source === 'string' && (Object.hasOwn(scenes,prev.source) ||
    (prev.source === 'local' && name)) ? prev.source : 'photo';
  const speed = Number.isFinite(prev.speed) ? Math.min(2,Math.max(.5,prev.speed)) : 1;
  return {source, name, speed, paused:prev.paused === true, revision:Number.isFinite(prev.revision) ? prev.revision : 0};
}

export function mountLive({profile, notify, reduce, initial, removePrompt}) {
  const video = $('#glassVideo'), fileInput = $('#btMovie');
  let all = initial || {}, key = '', url = '', token = 0, error = '', busy = false;
  const current = () => playback(all[profile().id]);
  const enabled = () => current().source !== 'photo';
  function title() {
    const s = current();
    return s.source === 'photo' ? 'Off · Choose a scene or your own video'
      : (scenes[s.source] || s.name) + ' · ' + (s.paused || reduce() ? 'Paused' : s.speed + '×');
  }
  function draw() {
    const p = profile(), s = current(), live = enabled(), local = s.source === 'local';
    $('#liveMode').textContent = 'For ' + p.name;
    for (const b of document.querySelectorAll('[data-loop]')) b.setAttribute('aria-pressed', String(b.dataset.loop === s.source));
    for (const b of document.querySelectorAll('#btWalls [data-scene]')) b.setAttribute('aria-pressed', String(!live && b.dataset.scene === p.wallpaper));
    $('#liveOff').disabled = !live;
    $('#liveControls').hidden = !live;
    $('#liveRate').value = String(s.speed);
    $('#liveRate').style.setProperty('--fill', (s.speed-.5)/1.5*100+'%');
    $('#liveSpeed').textContent = s.speed + '×';
    $('#livePause').textContent = s.paused ? 'Resume' : 'Pause';
    $('#livePause').disabled = reduce();
    $('#liveSaved').textContent = s.name;
    $('#liveSaved').title = 'Use ' + s.name;
    $('#liveSaved').setAttribute('aria-pressed', String(local));
    $('#liveSaved').hidden = $('#liveRemove').hidden = !s.name;
    $('#liveFormats').hidden = !!s.name;
    $('#liveChoose').disabled = $('#btPick').disabled = $('#liveRemove').disabled = $('#btTrash').disabled = busy;
    $('#btMovieName').textContent = live ? (scenes[s.source] || s.name) : 'MP4 or WebM';
    $('#btTrash').hidden = !local;
    $('#liveStatus').textContent = error || (busy ? 'Checking video…' :
      !live ? 'Select a scene to start. Videos stay on this device.' :
      reduce() ? 'Paused by Low power mode or Reduce Motion.' :
      s.paused ? 'Paused. Resume to play this scene.' : 'Loops silently and pauses in background tabs.');
    const heading = $('.s-section[data-id="live"] .s-head-sum');
    if (heading) heading.textContent = title();
    document.body.classList.toggle('live-selected',live);
  }
  function fail(msg) {
    error = msg;
    release();
    key = '';
    draw();
    notify(msg);
  }
  function sync() {
    draw();
    if (!url) return;
    const s = current(), active = token;
    video.muted = true;
    video.playbackRate = s.speed;
    if (document.hidden || reduce() || s.paused) { video.pause(); return; }
    if (video.paused !== false) video.play().catch(e => {
      if (active === token && e.name !== 'AbortError' && !document.hidden && !reduce() && !current().paused)
        fail('Playback failed. Try another scene or an H.264 MP4.');
    });
  }
  function release() {
    ++token;
    video.onloadeddata = video.onerror = null;
    video.pause();
    video.removeAttribute('src');
    video.hidden = true;
    video.load();
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    url = '';
    document.body.classList.remove('bt-playing');
  }
  async function refresh(force = false) {
    const id = profile().id, s = current();
    const next = JSON.stringify([id, s.source, s.source === 'local' ? s.revision : 0]);
    if (!force && next === key) { sync(); return; }
    key = next;
    error = '';
    release();
    draw();
    if (!enabled()) return;
    const active = token;
    try {
      if (s.source === 'local') {
        const movie = await clip('get',id);
        if (active !== token) return;
        if (!movie) return fail('This file is missing. Choose the video again.');
        url = URL.createObjectURL(movie);
      } else url = 'assets/live/' + s.source + '.mp4';
      video.onloadeddata = () => {
        if (active === token) document.body.classList.add('bt-playing');
      };
      video.onerror = () => {
        if (active === token) fail('This video could not play. Use H.264 MP4 or WebM.');
      };
      video.preload = 'auto';
      video.loop = video.muted = true;
      video.hidden = false;
      video.src = url;
      sync();
    } catch {
      if (active === token) fail('Video unavailable. Your photo is still active.');
    }
  }
  async function update(patch,id = profile().id) {
    all = {...all, [id]: playback({...playback(all[id]), ...patch})};
    refresh();
    try { await db.set({btMotion:all}); }
    catch { error = 'Playback changes could not be saved.'; draw(); notify(error); }
  }
  const choose = source => update({source, paused:false});
  const still = () => enabled() && choose('photo');
  $('#liveOff').onclick = still;
  for (const b of document.querySelectorAll('[data-loop]')) b.onclick = () => choose(b.dataset.loop);
  $('#liveSaved').onclick = () => choose('local');
  $('#livePause').onclick = () => update({paused:!current().paused});
  $('#liveRate').oninput = e => {
    const rate = Number(e.target.value);
    video.playbackRate = rate;
    $('#liveSpeed').textContent = rate + '×';
    e.target.style.setProperty('--fill',(rate-.5)/1.5*100+'%');
  };
  $('#liveRate').onchange = e => update({speed:Number(e.target.value)});
  $('#liveChoose').onclick = () => $('#liveFile').click();
  $('#btPick').onclick = () => fileInput.click();
  $('#liveRemove').onclick = $('#btTrash').onclick = async () => {
    const id = profile().id;
    if (busy || !current().name || !(await removePrompt()) || id !== profile().id) return;
    busy = true; draw();
    try {
      await clip('delete', id);
      const old = playback(all[id]);
      await update({source:old.source === 'local' ? 'photo' : old.source,name:'',revision:0},id);
    } catch { error = 'Could not remove the saved video.'; notify(error); }
    finally { busy = false; draw(); }
  };
  $('#liveFile').onchange = fileInput.onchange = async e => {
    const file = e.target.files[0], id = profile().id;
    e.target.value = '';
    if (!file || busy) return;
    if (!['video/mp4','video/webm'].includes(file.type)) {
      error = 'Select an MP4 or WebM file.'; draw(); notify(error); return;
    }
    const probe = document.createElement('video'), object = URL.createObjectURL(file);
    busy = true; error = ''; draw();
    let deadline;
    try {
      await new Promise((resolve,reject) => {
        deadline = setTimeout(reject,15000);
        probe.onloadeddata = resolve; probe.onerror = reject;
        probe.muted = true; probe.preload = 'auto'; probe.src = object;
      });
      if (!probe.videoWidth) throw Error('No video track');
      await clip('put',id,file);
      await update({source:'local',name:file.name,revision:Date.now(),paused:false},id);
      notify('Video saved for this mode.');
    } catch {
      error = 'Cannot save this video. Check the format and free disk space.'; notify(error);
    } finally {
      clearTimeout(deadline);
      probe.onloadeddata = probe.onerror = null; probe.removeAttribute('src'); probe.load();
      URL.revokeObjectURL(object); busy = false; draw();
    }
  };
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',release);
  window.addEventListener('pageshow',e => { if(e.persisted) refresh(true); });
  db.onChange(ch => {
    if (ch.btMotion) { all = ch.btMotion.newValue || {}; refresh(); }
  });
  refresh();
  return {refresh, sync, draw, still, title, enabled, clear:() => clip('clear').catch(()=>{})};
}
