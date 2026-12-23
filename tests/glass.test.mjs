import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { changeTimer, remaining, formatTime, uniqueSites, webOnly, scripts, accessAllowed, sources } from '../js/studio-core.js';
import { localDay, streak } from '../js/study-widgets.js';
import { builtInIcon } from '../js/dock-art.js';
const file=name=>new URL('../'+name,import.meta.url);
const manifest=JSON.parse(readFileSync(file('manifest.json')));
const artwork=JSON.parse(readFileSync(file('assets/brands/icons.json')));
test('New tabs require no blanket host permissions or automatic content scripts',()=>{
  assert.equal(manifest.manifest_version,3);
  assert(!manifest.host_permissions && !manifest.content_scripts);
  for(const permission of ['tabs','scripting'])assert(manifest.optional_permissions.includes(permission));
  for(const key of Object.keys(sources))assert.equal(accessAllowed(key),false)
});
test('All entry points, artwork, and opt-in scripts ship locally',()=>{
  const entries=[manifest.background.service_worker,manifest.chrome_url_overrides.newtab,...Object.values(manifest.icons),...scripts.flatMap(x=>x.js),'studio.css','js/studio.js','js/studio-core.js','js/study-widgets.js','vendor/ort/ort-wasm-simd-threaded.wasm'];
  for(const path of entries)assert(existsSync(file(path)),path);
  for(const s of scripts)assert(s.matches.every(m=>m.startsWith('https://')&&!m.startsWith('https://*/*')));
  assert.equal(builtInIcon('https://www.youtube.com'), artwork.youtube);
});
test('Saving a window ignores duplicate, internal, credentialed and incognito URLs',()=>{
  assert.deepEqual(uniqueSites([{url:'https://example.com',title:'A'},{url:'https://example.com/'},{url:'https://private.test/',incognito:true},{url:'chrome://extensions'},{url:'file:///notes'},{url:'https://a:b@example.org'}]),[{url:'https://example.com/',title:'A'}]);
  for(const u of ['javascript:alert(1)','data:,test','chrome-extension://x/index.html',null])assert.equal(webOnly(u),'')
});
test('Focus pause, resume, end and reset use a wall-clock deadline',()=>{
  let s=changeTimer({minutes:25,left:1500,until:0},'start',1000);
  assert.equal(formatTime(remaining(s,2000)),'24:59');
  s=changeTimer(s,'pause',11000);assert.equal(remaining(s,60000),1490);
  s=changeTimer(s,'start',60000);assert.equal(remaining(s,80000),1470);
  assert.equal(remaining(s,1600000),0);
  assert.equal(changeTimer(s,'reset').left,1500);
});
test('Habit streaks include yesterday until the next check-in',()=>{
  assert.equal(streak([23,24,26,27,28],28),3);
  assert.equal(streak([23,24,26,27],28),2);
  assert.equal(streak([23,24],28),0);
});
test('Countdown is based on local dates including leap day',()=>{
  assert.equal(localDay(new Date(2024,2,1,0))-localDay(new Date(2024,1,28,23)),2);
  assert.equal(localDay(new Date(2026,11,22,0)),localDay(new Date(2026,11,22,23)));
});

import {selectedCity} from '../js/weather.js';
test('Optional permissions omit geolocation and runtime requests are absent',()=>{
  assert.deepEqual([...manifest.optional_permissions].sort(), ['scripting','tabs']);
  assert(!manifest.permissions.includes('geolocation'));
  assert(!Object.hasOwn(sources,'location'));
  for(const script of ['studio-core','app','widgets-more','weather']){
    assert.doesNotMatch(readFileSync(file('js/'+script+'.js'),'utf8'),/\bgeolocation\b|\bgetCurrentPosition\b|\buseMyLoc\b/i);
  }
});
test('Only valid city selections are used for weather',()=>{
  const city={name:'Mumbai',lat:19.07,lon:72.88};
  assert.equal(selectedCity(city),city);
  for(const bad of [undefined,null,{auto:true},{...city,auto:true},{...city,lat:91},{...city,lon:181},{...city,name:''}])assert.equal(selectedCity(bad),null)
});

test('All 47 preset websites have distinct, packaged, high-resolution icons', () => {
  const block = readFileSync(file('js/app.js'), 'utf8').split('const POPULAR = {')[1].split('};')[0];
  const sites = block.match(/https:[^']+/g);
  const images = sites.map(builtInIcon);
  assert.equal(sites.length, 47);
  assert.equal(new Set(images).size, 47);
  assert.deepEqual(new Set(images), new Set(Object.values(artwork)));
  for (const url of images) {
    assert.match(url, /^data:image\/(png|svg\+xml);base64,/);
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    if (url.startsWith('data:image/png;')) {
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(bytes.readUInt32BE(16), 256);
      assert.equal(bytes.readUInt32BE(20), 256);
    } else {
      assert.match(bytes.toString(), /<svg[^>]+viewBox=/);
      assert.doesNotMatch(bytes.toString(), /<script|href=|<foreignObject/i);
    }
  }
});
test('Local shortcut resolution respects exact hosts, known aliases and paths', () => {
  for (const [url, icon] of [
    ['m.instagram.com/username','instagram'],['whatsapp.com','whatsapp'],
    ['music.youtube.com/watch?v=1','youtube-music'],['youtu.be/abc','youtube'],
    ['twitter.com','x'],['www.hotstar.com/in','jiohotstar'],
    ['docs.google.com/spreadsheets/d/abc','google-sheets'],['docs.google.com/document/d/abc','google-docs'],
    ['tv.apple.com/in','apple-tv-plus'],['chat.openai.com/','chatgpt']
  ]) assert.equal(builtInIcon('https://' + url), artwork[icon]);
  for (const url of ['https://instagram.com.example.org','https://constructor','https://atlassian.com/software/confluence','file://youtube.com','bad link',null]) {
    assert.equal(builtInIcon(url), '');
  }
});

import {cleanLook, clockOptions, listOptions} from '../js/appearance.js';
import {playback, scenes} from '../js/live.js';

test('Older preferences keep the original appearance and custom movie selection', () => {
  assert.deepEqual(cleanLook({}),{...clockOptions,...listOptions});
  assert.deepEqual(playback('Evening.mp4'),{source:'local',name:'Evening.mp4',speed:1,paused:false,revision:0});
  assert.equal(playback().source,'photo');
  assert.equal(playback({source:'photo',name:'Evening.mp4'}).name,'Evening.mp4');
});
test('Glass, pixels, picker spacing and video playback stay in range', () => {
  const x=cleanLook({clockPixels:540,glassBlur:-2,glassEdge:9,glassTint:900,
    pickerSize:1,pickerGap:800,clockFixed:true,pickerView:'list',clockGlass:true});
  assert.equal(x.clockPixels,480);assert(x.clockFixed && x.clockGlass);
  assert.equal(x.glassBlur,0);assert.equal(x.glassEdge,4);assert.equal(x.glassTint,90);
  assert.equal(x.pickerView,'list');assert.equal(x.pickerSize,28);assert.equal(x.pickerGap,20);
  assert.equal(cleanLook({pickerView:'arbitrary'}).pickerView,'grid');
  assert.equal(playback({source:'local'}).source,'photo');
  assert.equal(playback({source:'https://example.org/test.mp4'}).source,'photo');
  assert.equal(playback({source:'constructor'}).source,'photo');
  assert.equal(playback({speed:32}).speed,2);assert.equal(playback({speed:-1}).speed,.5);
});
test('All offline scenes include a thumbnail and a playable-container signature', () => {
  assert.deepEqual(Object.keys(scenes),['aurora','afterglow','silk']);
  for(const id of Object.keys(scenes)) {
    const path='assets/live/'+id;
    const movie=readFileSync(file(path+'.mp4'));
    assert.equal(movie.subarray(4,8).toString(),'ftyp');
    assert(movie.includes('avc1'));assert(!movie.includes('mp4a'));
    assert.equal(readFileSync(file(path+'.jpg')).readUInt16BE(0),0xffd8);
    assert.equal(playback({source:id}).source,id);
  }
});

import {lookDefaults, readLook, resolvedScheme, paintRange} from '../js/material.js';

test('Older Studio preferences keep the chosen color, dial and adjustments', () => {
  const older = {theme:'ocean',dial:'print',blur:0,shade:55,lift:false,depth:true,quiet:true};
  assert.deepEqual(readLook(older), {...lookDefaults,...older});
  for (const input of [undefined, null, 8, 'dark', [], {}]) assert.deepEqual(readLook(input),lookDefaults);
});

test('Only recognized appearance settings survive a restore', () => {
  const input={theme:'constructor',scheme:'night',dial:'inherit',shade:-10,density:140,
    blur:Infinity,depth:'false',solid:1,quiet:'true',unexpected:'ignored'};
  assert.deepEqual(readLook(input),{...lookDefaults,shade:0,density:100});
  const chosen={...lookDefaults,scheme:'dark',theme:'graphite',solid:true,blur:0,density:0,shade:65};
  assert.deepEqual(readLook(JSON.parse(JSON.stringify(chosen))), chosen);
  assert.equal(readLook({density:-1}).density,0);
  assert.equal(readLook({blur:120}).blur,40);
});

test('System changes affect only the automatic color scheme', () => {
  assert.equal(resolvedScheme('system',true),'dark');
  assert.equal(resolvedScheme('system',false),'light');
  for (const override of ['dark','light']) for(const dark of [true,false])
    assert.equal(resolvedScheme(override,dark),override);
});

test('Picker and Studio slider fills follow the actual range, including nonzero starts', () => {
  for (const [min,max,valueAsNumber,expected] of [[28,76,28,'0%'],[28,76,52,'50%'],[0,40,40,'100%'],[0,100,30,'30%']]) {
    let painted;
    paintRange({min:String(min),max:String(max),valueAsNumber,style:{setProperty(k,v){painted=[k,v]}}});
    assert.deepEqual(painted,['--fill',expected]);
  }
});

test('The glass stylesheet, clock surface and its filter ship together', () => {
  const html=readFileSync(file('newtab.html'),'utf8');
  const css=readFileSync(file('glass.css'),'utf8');
  assert.match(html,/href="glass\.css"/);
  assert.match(html,/id="glPolish"/);
  assert.match(html,/id="clockPolish" href="#clockOutline"/);
  assert.match(css,/--gl-color-surface/);
  assert.match(css,/backdrop-filter:var\(--gl-filter\)/);
  assert(!/src="https?:|href="https?:/.test(html));
});

test('LumaTab ships both clock presets and a valid Studio setup', () => {
  assert.equal(manifest.name, 'LumaTab');
  const defaults = JSON.parse(readFileSync(file('assets/lumatab-defaults.json')));
  const {state, btLook} = defaults;
  assert.deepEqual(readLook(btLook), btLook);
  assert.equal(state.activeProfile, 'chill');
  for (const [mode, wall, px, position] of [['chill','glen',232,17], ['work','mist',217,19.5]]) {
    const profile = state.profiles.find(p => p.id === mode);
    assert.equal(profile.wallpaper, wall);
    assert(existsSync(file('assets/wallpaper-' + wall + '.jpg')));
    const preset = profile.wallClocks[wall];
    assert(preset.clockGlass && preset.clockFixed);
    assert.equal(preset.clockPixels, px);
    assert.equal(preset.top, position);
  }
});

test('Bundled shortcuts, folder links and custom artwork are portable', () => {
  const setup = JSON.parse(readFileSync(file('assets/lumatab-defaults.json')));
  assert(!('notes' in setup || 'btAccess' in setup));
  for (const mode of setup.state.profiles) {
    const ids = new Set(mode.apps.map(a => a.id));
    for (const app of mode.apps) {
      if (app.builtin === 'notes') assert.equal(app.url, 'newtab.html#notes');
      else assert.match(app.url, /^https:\/\//);
      if (app.icon?.kind === 'data') assert.match(setup['icon:' + app.id], /^data:image\/png;base64,/);
    }
    for (const widget of mode.widgets) {
      if (widget.type === 'folder') assert(widget.data.ids.every(id => ids.has(id)));
    }
  }
});

test('Public defaults contain no location, linked accounts or saved notes', () => {
  const setup = JSON.parse(readFileSync(file('assets/lumatab-defaults.json')));
  const state = setup.state;
  for (const cfg of [state.settings, ...Object.values(state.modeSettings)]) {
    assert.equal(cfg.weatherLoc, null);
    assert.equal(cfg.weatherOn, false);
    assert.equal(cfg.brandfetchId, '');
  }
  assert.deepEqual(Object.keys(setup).sort(), ['betterTab','btLook','icon:app_deepseek','state']);
  for (const profile of state.profiles) {
    for (const app of profile.apps) {
      if (app.builtin === 'notes') continue;
      const url = new URL(app.url);
      assert.equal(url.protocol, 'https:');
      assert.equal(url.username + url.password + url.search + url.hash, '');
    }
  }
});
