import {tints as themes, readLook, resolvedScheme, paintRange, bindHighlights} from './material.js';
import {mountLive,scenes,sceneButton} from './live.js';
import {uiConfirm} from './ui-dialog.js';
import * as db from './store.js';
import {sources, forgetAccess, extraSites, accessAllowed, setAccess, readAccess, remaining, formatTime, changeTimer, uniqueSites, webOnly} from './studio-core.js';
export {readAccess, accessAllowed, forgetAccess} from './studio-core.js';
export {builtInIcon} from './dock-art.js';
const $=s=>document.querySelector(s);
const make=(tag,attrs={},txt='')=>Object.assign(document.createElement(tag),{textContent:txt},attrs);
const glyph=path=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const marks={
  sun:glyph('<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M19.8 4.2l-1.5 1.5M5.7 18.3l-1.5 1.5"/>'),
  moon:glyph('<path d="M21 14a9.5 9.5 0 01-11-11A9.4 9.4 0 1021 14Z"/>'),
  system:glyph('<circle cx="12" cy="12" r="9"/><path fill="currentColor" stroke="none" d="M12 3a9 9 0 0 1 0 18Z"/>'),
  arrow:glyph('<path d="m9 5 7 7-7 7"/>'),
  check:glyph('<path d="m5 12 4 4 10-10"/>'),
  focus:glyph('<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 0v3m6 2 2-2m-8 8 3-4"/>'),
  studio:glyph('<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>'),
  close:glyph('<path d="m6 6 12 12M6 18 18 6"/>'),
  sparkle:glyph('<path d="M10 4c0 6-2 9-8 9 6 0 8 2 8 9 0-7 2-9 8-9-6 0-8-3-8-9Zm9-3v6m-3-3h6"/>'),
  eye:glyph('<path d="M2 12q10-15 20 0Q12 27 2 12"/><circle cx="12" cy="12" r="3"/>')
};

const focusDefaults={minutes:25,left:1500,until:0,task:''};
const titleCase=s=>s[0].toUpperCase()+s.slice(1);
const sectionNames={look:'Appearance',focus:'Focus',tabs:'Tabs',privacy:'Privacy'};

const roots=['dusk','glen','mist','builtin'];
export async function mountStudio(app){
  const {body}=document, root=document.documentElement;
  const saved=await db.get(['btLook','btTimer','btSpaces','btMotion']);
  let look=readLook(saved.btLook),timer={...focusDefaults,...saved.btTimer};
  let spaces=saved.btSpaces||[],panel='look';
  let noticeId,focusTick;
  let zen=false,sound=null;
  const mediaQ=matchMedia('(prefers-reduced-motion: reduce)');
  const darkOS=matchMedia('(prefers-color-scheme: dark)');
  const lessGlass=matchMedia('(prefers-reduced-transparency: reduce)');
  const insert=(el,position,html)=>el.insertAdjacentHTML(position,html);
  insert($('#widgetsBtn'),'beforebegin','<button class="bt-chip" id="btFocus" aria-label="Focus timer">'+marks.focus+'<span>Focus</span></button>');
  insert($('.topbar'),'beforeend','<button id="btOpen" class="round-btn" title="Glass Studio" aria-label="Open Glass Studio">'+marks.studio+'</button>');
  insert($('.sr-bar'),'beforeend','<button type="button" id="btFind" title="Commands (Alt + K)" aria-label="Open commands">'+marks.sparkle+'<span>⌥ K</span></button>');
  insert(body,'beforeend',`
    <button id="btReturn" class="bt-chip" hidden>${marks.eye} Exit Zen</button>
    <dialog id="btStudio" class="bt-surface" aria-labelledby="btTitle">
      <div class="bt-heading"><h2 id="btTitle">Glass Studio</h2><button id="btClose" aria-label="Close Studio">${marks.close}</button></div>
      <nav id="btNav" aria-label="Studio sections">${Object.entries(sectionNames).map(([id,t])=>'<button data-page="'+id+'">'+t+'</button>').join('')}</nav>
      <div id="btPages">
        <section data-tab="look">
          <div class="bt-line gl-section"><h3>Liquid Glass</h3><button class="bt-link" id="btDefault">Reset style</button></div>
          <div id="btSchemes" role="group" aria-label="Color scheme">
            <button data-scheme="light">${marks.sun}Light</button>
            <button data-scheme="dark">${marks.moon}Dark</button>
            <button data-scheme="system">${marks.system}System</button>
          </div>
          <div id="btThemes" role="group" aria-label="Glass tint"></div>
          <div class="gl-card">
            <label class="bt-line">Glass blur<input type="range" id="btBlur" min="0" max="40"><output for="btBlur"></output></label>
            <label class="bt-line">Glass density<input type="range" id="btDensity" min="0" max="100"><output for="btDensity"></output></label>
            <label class="bt-line">Reduce transparency<input id="bt-solid" type="checkbox" role="switch"></label>
            <small id="btSolidHint" hidden></small>
          </div>
          <div class="bt-line gl-section"><h3>Clock</h3><button class="bt-link" id="btClock">Size &amp; style ${marks.arrow}</button></div>
          <div class="gl-card">
            <label class="bt-line">Liquid Glass clock<input id="btGlassClock" type="checkbox" role="switch"></label>
            <div class="bt-line"><label for="btDial">Clock face</label><select id="btDial"><option value="soft">Rounded</option><option value="tall">Original</option><option value="print">Serif</option></select></div>
          </div>
          <div class="bt-line gl-section"><h3>Wallpaper</h3><button class="bt-link" id="btLibrary">Photos &amp; depth ${marks.arrow}</button></div>
          <div id="btWalls" role="group" aria-label="Photos"></div>
          <label class="bt-line">Wallpaper shade<input type="range" id="btShade" min="0" max="65"><output for="btShade"></output></label>
          <div class="bt-line gl-section"><h3>Live wallpaper</h3><button class="bt-link" id="btScenes">Playback ${marks.arrow}</button></div>
          <div class="live-grid" id="btLoops" role="group" aria-label="Live wallpapers">${Object.keys(scenes).map(sceneButton).join('')}</div>
          <div class="bt-line bt-video"><button id="btPick">Choose video</button><small id="btMovieName">Local MP4 or WebM</small><button id="btTrash" hidden>Remove</button></div>
          <input type="file" id="btMovie" accept="video/mp4,video/webm" hidden>
          <div class="bt-line gl-section"><h3>Motion &amp; power</h3></div>
          <div id="btOptions" class="gl-card"></div>
          <div class="bt-line bt-actions"><button id="btZen">Zen view</button><button id="btSettings">All settings ${marks.arrow}</button></div>
        </section>
        <section data-tab="focus" hidden>
          <div class="bt-circle"><div><strong id="btTime"></strong><small id="btPhase">Ready</small></div></div>
          <input id="btTask" class="bt-text" type="text" maxlength="100" placeholder="What are you working on?" aria-label="Focus task">
          <div id="btDurations" class="bt-line">${[5,15,25,50].map(n=>'<button data-min="'+n+'">'+n+' min</button>').join('')}</div>
          <div class="bt-line bt-actions"><button id="btReset">Reset</button><button class="bt-primary" id="btGo">Start</button></div>
          <h3>Ambient sound</h3>
          <div id="btAudio" class="bt-line"><button data-noise="off">Off</button><button data-noise="rain">Rain</button><button data-noise="tide">Waves</button><button data-noise="brown">Brown noise</button></div>
          <label class="bt-line">Volume<input id="btVolume" type="range" min="0" max="100" value="30"><output>30%</output></label>
          <p>Sound plays in this tab. Your timer stays in sync across new tabs. Open any new tab to check your time.</p>
        </section>
        <section data-tab="tabs" hidden>
          <h3>Saved workspaces</h3>
          <p>Save the web pages in this window as a set. Restore opens missing pages and leaves your current tabs alone.</p>
          <div class="bt-line"><input id="btName" class="bt-text" type="text" maxlength="50" aria-label="Workspace name" placeholder="Workspace name"><button id="btCapture" class="bt-primary">Save tabs</button></div>
          <p>Saved titles and URLs stay in this browser and are excluded from backups. Keep private links out of shared profiles.</p>
          <div id="btSpaces"></div>
          <div id="btReview" hidden></div>
        </section>
        <section data-tab="privacy" hidden>
          <h3>Optional access</h3>
          <p>Allow only the tools you use. Refresh an existing streaming tab after enabling its service. Switching it off clears saved progress.</p>
          <div id="btPermissions"></div>
          <h3>Jira or self-hosted GitLab</h3>
          <div class="bt-line"><input id="btOrigin" class="bt-text" type="url" placeholder="https://team.atlassian.net" aria-label="Service address"><button id="btGrant">Allow site</button></div>
          <p>Access applies only to the selected HTTPS host. Online services use their own privacy policies.</p>
          <button id="btRevoke">Remove all optional access</button>
        </section>
      </div>
      <div id="btStatus" role="status" hidden></div>
    </dialog>
    <dialog id="btPalette" class="bt-surface" aria-label="Commands">
      <label class="bt-query">${marks.sparkle}<input type="text" id="btQuery" role="combobox" aria-controls="btMatches" aria-expanded="true" aria-autocomplete="list" placeholder="Search apps and commands" autocomplete="off" aria-label="Search commands"><kbd>esc</kbd></label>
      <div id="btMatches" role="listbox" aria-label="Matches"></div>
    </dialog>`);
  const dlg=$('#btStudio'),pal=$('#btPalette'),clock=$('#btFocus span');
  const bind=(selector,callback)=>$(selector).addEventListener('click',callback);
  const message=t=>{const e=$('#btStatus');e.textContent=t;e.hidden=!t;clearTimeout(noticeId);if(t)noticeId=setTimeout(()=>e.hidden=true,5100)};
  for(const modal of [dlg,pal])modal.addEventListener('click',e=>{
    const b=modal.getBoundingClientRect();
    if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close()
  });
  function open(id='look',hint=''){
    panel=id; if(pal.open)pal.close();if(zen)toggleZen();
    for(const el of dlg.querySelectorAll('[data-tab]'))el.hidden=el.dataset.tab!==panel;
    for(const el of dlg.querySelectorAll('[data-page]'))el.setAttribute('aria-pressed',el.dataset.page===panel);
    if(!dlg.open)dlg.showModal();
    $('#btPages').scrollTop=0;message(hint);
    if(id==='tabs')drawSpaces();
    if(id==='privacy')readAccess().then(drawAccess);
    if(id==='look')drawLook();
    if(id==='focus')tick();
  }
  bind('#btOpen',()=>open());bind('#btClose',()=>dlg.close());bind('#btFocus',()=>open('focus'));
  for(const btn of dlg.querySelectorAll('[data-page]'))btn.onclick=()=>open(btn.dataset.page);
  bind('#btSettings',()=>{dlg.close();app.settings()});
  for (const [selector,section] of [['#btLibrary','wallpaper'],['#btScenes','live'],['#btClock','clock']]) {
    bind(selector,()=>{dlg.close();app.settings(section)});
  }
  function toggleZen(){
    zen=!zen;body.classList.toggle('zen',zen);$('#btReturn').hidden=!zen;
    for(const e of document.querySelectorAll('.topbar,.dock-wrap,.widget-layer'))e.inert=zen;
    if(zen){dlg.close();$('#btReturn').focus()}else $('#btOpen').focus()
  }
  bind('#btZen',toggleZen);bind('#btReturn',toggleZen);
  const reduce=()=>look.quiet||mediaQ.matches;
  const live = mountLive({profile:app.profile,notify:message,reduce,initial:saved.btMotion,
    removePrompt:()=>uiConfirm({title:'Remove saved video?', message:'This removes the local copy for this mode. Your original file stays on your device.', confirmLabel:'Remove',danger:true})});
  function style(){
    root.dataset.glTheme=resolvedScheme(look.scheme,darkOS.matches);
    body.dataset.tint=look.theme;
    body.classList.toggle('gl-solid',look.solid||lessGlass.matches||look.quiet);
    root.style.setProperty('--gl-density',look.density / 100);
    body.dataset.dial=look.dial;
    body.classList.toggle('bt-economy',look.quiet);
    body.classList.toggle('bt-lift',look.lift&&!reduce());
    body.classList.toggle('bt-depth',look.depth&&!reduce());
    root.style.setProperty('--bt-blur',(look.quiet?0:look.blur)+'px');
    root.style.setProperty('--bt-shade',look.shade/100);
    live.sync(); app.updateGlass()
  }
  function saveLook(){style();drawLook();db.set({btLook:look})}
  bindHighlights(()=>reduce()||body.classList.contains('gl-solid'));
  for(const b of dlg.querySelectorAll('[data-scheme]')){
    b.onclick=()=>{look.scheme=b.dataset.scheme;saveLook()};
  }
  $('#bt-solid').onchange=e=>{look.solid=e.target.checked;saveLook()};
  $('#btGlassClock').onchange=e=>{app.setGlassClock(e.target.checked);drawLook()};
  for(const id of roots){
    const w=app.walls[id],btn=make('button',{title:w.name});btn.dataset.scene=id;
    btn.append(make('img',{src:w.thumb,alt:''}),make('span',{},w.name));$('#btWalls').append(btn);
    btn.onclick=()=>{app.useWallpaper(id);drawLook()}
  }
  for(const [id,name] of Object.entries(themes)){
    const btn=make('button',{title:name+' tint'});
    btn.innerHTML='<span class="gl-sample">'+marks.check+'</span>';
    btn.append(make('span',{},name));btn.dataset.tint=id;btn.onclick=()=>{look.theme=id;saveLook()};$('#btThemes').append(btn)
  }
  for(const [id,txt] of Object.entries({lift:'Magnify dock icons',depth:'Pointer parallax',quiet:'Low power mode'})){
    const label=make('label',{className:'bt-line'},txt),input=make('input',{type:'checkbox',id:'bt-'+id});
    input.setAttribute('role','switch');
    input.onchange=()=>{look[id]=input.checked;saveLook()};label.append(input);$('#btOptions').append(label)
  }
  function drawLook(){
    $('#btDial').value=look.dial;
    const blocked=look.quiet||lessGlass.matches;
    $('#bt-solid').checked=look.solid||blocked;
    $('#bt-solid').disabled=blocked;
    $('#btSolidHint').hidden=!blocked;
    $('#btSolidHint').textContent=look.quiet?'Low power mode keeps panels opaque.':'Your system is reducing transparency.';
    $('#btDensity').disabled=$('#btBlur').disabled=look.solid||blocked;
    $('#btGlassClock').checked=!!app.state().settings.clockGlass&&!app.state().settings.clockMini;
    $('#btDial').disabled=!!app.state().settings.clockMini;
    for(const b of dlg.querySelectorAll('[data-scheme]')) b.setAttribute('aria-pressed',b.dataset.scheme===look.scheme);
    for(const k of ['blur','density','shade']){
      const el=$('#bt'+titleCase(k));el.value=look[k];paintRange(el);el.nextElementSibling.textContent=look[k]+(k==='blur'?'px':'%')
    }
    for(const k of ['lift','depth','quiet'])$('#bt-'+k).checked=look[k];
    for(const b of dlg.querySelectorAll('[data-tint]'))b.setAttribute('aria-pressed',b.dataset.tint===look.theme);
    live.draw();
  }
  $('#btDial').onchange=e=>{look.dial=e.target.value;saveLook()};
  for(const key of ['blur','density','shade']){
    const el=$('#bt'+titleCase(key));el.oninput=()=>{look[key]=+el.value;paintRange(el);style();el.nextElementSibling.textContent=el.value+(key==='blur'?'px':'%')};el.onchange=saveLook
  }
  bind('#btDefault',()=>{look=readLook(app.defaultLook);saveLook()});
  mediaQ.addEventListener('change',style);
  darkOS.addEventListener('change',style);
  lessGlass.addEventListener('change',()=>{style();drawLook()});
  let frame=0;
  document.addEventListener('pointermove',e=>{
    if(!look.depth||reduce()||frame||document.hidden||dlg.open)return;
    frame=requestAnimationFrame(()=>{frame=0;root.style.setProperty('--px',(e.clientX/innerWidth-.5)*14+'px');root.style.setProperty('--py',(e.clientY/innerHeight-.5)*11+'px')})
  },{passive:true});
  function tick(){
    clearTimeout(focusTick);
    const sec=remaining(timer),running=timer.until>0&&sec>0;
    const phase=!sec?'Complete':running?'Focusing':sec===timer.minutes*60?'Ready':'Paused';
    const wasTiming=$('#btFocus').classList.contains('timing');
    const label=formatTime(sec);clock.textContent=!sec?'Done':running||phase==='Paused'?label:'Focus';
    $('#btFocus').classList.toggle('timing',running);$('#btFocus').title=(timer.task||'Focus')+' · '+label;
    if(running!==wasTiming)requestAnimationFrame(app.fitTopbar);
    $('#btPhase').textContent=phase;$('#btTime').textContent=label;
    $('.bt-circle').style.setProperty('--progress',(1-sec/(timer.minutes*60))*360+'deg');
    $('#btGo').textContent=running?'Pause':!sec?'Start again':phase==='Paused'?'Resume':'Start focus';
    if(document.activeElement!==$('#btTask'))$('#btTask').value=timer.task;
    for(const b of dlg.querySelectorAll('[data-min]'))b.setAttribute('aria-pressed',timer.minutes===+b.dataset.min);
    if(running&&!document.hidden)focusTick=setTimeout(tick,Math.min(1000,Math.max(40,timer.until-Date.now()-(sec-1)*1000+10)))
  }
  function saveTimer(){tick();db.set({btTimer:timer})}
  $('#btTask').onchange=e=>{timer.task=e.target.value.trim();saveTimer()};
  for(const b of dlg.querySelectorAll('[data-min]'))b.onclick=()=>{
    if(timer.until&&remaining(timer)>0)return message('Pause the timer before changing its length.');
    timer=changeTimer({...timer,minutes:+b.dataset.min},'reset');saveTimer()
  };
  bind('#btGo',()=>{timer=changeTimer(timer,timer.until&&remaining(timer)?'pause':'start');saveTimer()});
  bind('#btReset',()=>{timer=changeTimer(timer,'reset');saveTimer()});
  function audio(kind){
    if(sound){sound.ctx.close().catch(()=>{});sound=null}
    for(const b of dlg.querySelectorAll('[data-noise]'))b.setAttribute('aria-pressed',b.dataset.noise===kind);
    if(kind==='off')return;
    const ctx=new AudioContext(),src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
    const buf=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
    for(let i=0;i<2;i++){
      let last=0;const arr=buf.getChannelData(i);
      for(let n=0;n<arr.length;n++){
        const x=Math.random()*2-1;last=.985*last+.03*x;
        arr[n]=kind==='brown'?last*2:x
      }
    }
    src.buffer=buf;src.loop=true;filter.type='lowpass';filter.frequency.value=kind==='rain'?4500:850;
    src.connect(filter);const level=ctx.createGain();filter.connect(level);level.connect(gain);
    if(kind==='tide'){
      const lfo=ctx.createOscillator(),range=ctx.createGain();lfo.frequency.value=.125;range.gain.value=.55;
      level.gain.value=.7;lfo.connect(range);range.connect(level.gain);lfo.start()
    }
    gain.gain.value=+$('#btVolume').value/340;gain.connect(ctx.destination);src.start();sound={ctx,gain}
  }
  for(const b of dlg.querySelectorAll('[data-noise]'))b.onclick=()=>{try{audio(b.dataset.noise)}catch{audio('off');message('Audio is unavailable in this browser.')}};
  paintRange($('#btVolume'));
  $('#btVolume').oninput=e=>{paintRange(e.target);e.target.nextElementSibling.textContent=e.target.value+'%';if(sound)sound.gain.gain.setTargetAtTime(+e.target.value/340,sound.ctx.currentTime,.06)};
  audio('off');
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pagehide',()=>{clearTimeout(focusTick);audio('off')});
  window.addEventListener('pageshow',e=>{if(e.persisted)tick()});
  // The tab list is read only after a user action. Preview before recording any URLs.
  let draft=null;
  const tabs=()=>chrome.tabs.query({currentWindow:true});
  const tabAccess=async()=>accessAllowed('tabs')||await setAccess('tabs',true);
  function listPages(items,target,editing=false){
    for(const site of items){
      const line=make(editing?'label':'div',{className:'bt-site'});
      if(editing)line.append(make('input',{type:'checkbox',checked:true}));
      const t=make('div');t.append(make('b',{},site.title),make('small',{},new URL(site.url).hostname));
      line.append(t);target.append(line)
    }
  }
  function drawSpaces(){
    const target=$('#btSpaces'),review=$('#btReview');target.replaceChildren();review.replaceChildren();
    review.hidden=!draft;target.hidden=!!draft;$('#btCapture').disabled=!!draft;
    if(draft){
      review.append(make('h3',{},'Choose pages to save'));listPages(draft,review,true);
      const actions=make('div',{className:'bt-line bt-actions'}),cancel=make('button',{},'Cancel'),save=make('button',{className:'bt-primary'},'Save selection');
      actions.append(cancel,save);review.append(actions);
      cancel.onclick=()=>{draft=null;drawSpaces()};
      save.onclick=async()=>{
        const inputs=review.querySelectorAll('input'),items=draft.filter((_,i)=>inputs[i].checked);
        if(!items.length)return message('Select one or more pages.');
        const name=$('#btName').value.trim()||app.profile().name+' · '+new Date().toLocaleDateString();
        spaces=[{name,id:crypto.randomUUID(),items},...spaces];draft=null;$('#btName').value='';
        await db.set({btSpaces:spaces});drawSpaces();message('Workspace saved on this device.')
      };return
    }
    if(!spaces.length)target.append(make('div',{className:'bt-empty'},'No saved workspaces yet.'));
    for(const group of spaces){
      const section=make('div',{className:'bt-group'}),details=make('details'),actions=make('div',{className:'bt-line bt-actions'});
      const title=make('summary',{},group.name+' · '+group.items.length+(group.items.length===1?' tab':' tabs'));
      details.append(title);listPages(group.items,details);
      const restore=make('button',{},'Restore'),remove=make('button',{},'Delete');
      actions.append(remove,restore);section.append(details,actions);target.append(section);
      restore.onclick=async()=>{
        try{
          if(!await tabAccess())return message('Tab access declined.');
          const seen=new Set(uniqueSites(await tabs()).map(t=>t.url));let n=0;
          for(const site of uniqueSites(group.items)){if(seen.has(site.url))continue;
            await chrome.tabs.create({url:site.url,active:false});n++}
          message(n?'Opened '+n+(n===1?' tab.':' tabs.'):'All pages are already open.')
        }catch{message('Unable to restore tabs. Check tab access.')}
      };
      remove.onclick=async()=>{
        if(remove.textContent!=='Confirm delete'){remove.textContent='Confirm delete';setTimeout(()=>remove.textContent='Delete',3800);return}
        spaces=spaces.filter(g=>g.id!==group.id);await db.set({btSpaces:spaces});drawSpaces()
      }
    }
  }
  bind('#btCapture',async()=>{
    try{
      if(!await tabAccess())return message('Tab access declined. Nothing was saved.');
      const items=uniqueSites(await tabs());
      if(!items.length)return message('Open some websites in this window first.');
      draft=items;drawSpaces()
    }catch{message('Use the unpacked extension in Chrome to save tabs.')}
  });
  dlg.addEventListener('close',()=>{draft=null;$('#btReview').replaceChildren()});
  async function toggleAccess(id,enabled){
    try{
      if(!await setAccess(id,enabled))message('Permission declined. Access stays off.');
      else message(enabled?'Allowed. Reload existing service pages to use this feature.':'Access removed.');
    }catch{message('Could not change access. Check browser permissions.')}
    await readAccess();drawAccess();app.refresh()
  }
  function drawAccess(){
    const el=$('#btPermissions');el.replaceChildren();
    for(const k of [...Object.keys(sources),...extraSites()]){
      const [name,desc]=sources[k]||[new URL(k).host,'Custom service'];
      const row=make('label',{className:'bt-line'}),label=make('div');
      label.append(make('b',{},name),make('small',{},desc));
      const input=make('input',{type:'checkbox',checked:accessAllowed(k)});
      input.onchange=()=>{input.disabled=true;toggleAccess(k,input.checked)};
      row.append(label,input);el.append(row)
    }
  }
  bind('#btGrant',()=>{
    try{
      const url=new URL($('#btOrigin').value.trim());
      if(url.protocol!=='https:'||url.username||url.password||url.hostname.includes('*')||url.port)throw Error();
      const origin=url.origin+'/*';if(Object.values(sources).some(v=>v[2].includes(origin)))return message('Use the matching service switch above.');
      toggleAccess(origin,true);$('#btOrigin').value=''
    }catch{message('Enter a specific HTTPS site address.')}
  });
  bind('#btRevoke',async()=>{
    try{
      await forgetAccess();drawAccess();app.refresh();message('Optional access removed.')
    }catch{message('Some permissions could not be removed. Check Chrome settings.')}
  });
  const field=$('#btQuery'),matches=$('#btMatches');let active=0;
  function highlight(){
    const buttons=[...matches.querySelectorAll('button')];
    if(!buttons.length){field.removeAttribute('aria-activedescendant');return}
    buttons.forEach((b,i)=>b.setAttribute('aria-selected',i===active));
    buttons[active]?.scrollIntoView({block:'nearest'});field.setAttribute('aria-activedescendant','btItem'+active)
  }
  function results(){
    const q=field.value.trim().toLowerCase();matches.replaceChildren();active=0;
    const choices=[
      ['Start or pause focus','Timer',()=>$('#btGo').click()],['Open notes','Notes',app.notes],
      ['Enter Zen view','View',toggleZen],['Search the web','Search',app.focusSearch],
      ['Add a widget','Widgets',()=>app.add('widgets')],['Add an app','Dock',()=>app.add('apps')],
      ['Live wallpaper','Settings',()=>app.settings('live')],['Liquid Glass clock','Settings',()=>app.settings('clock')],
      ['App list','Settings',()=>app.settings('appbar')],
      ['Night mode','View',()=>$('#nightBtn').click()],['All settings','Settings',app.settings],
      ...Object.entries(sectionNames).map(([id,t])=>[t==='Tabs'?'Save or restore workspace':t,'Studio',()=>open(id)]),
      ...app.state().profiles.map(p=>[p.name+' mode','Switch',()=>app.switchMode(p.id)]),
      ...roots.map(id=>[app.walls[id].name+' wallpaper','Scene',()=>app.useWallpaper(id)]),
      ...app.state().profiles.flatMap(p=>p.apps.filter(a=>!a.builtin&&webOnly(a.url)).map(a=>[a.name,p.name,()=>location.assign(webOnly(a.url)),app.icon(a)]))
    ];
    for(const [title,kind,run,icon] of choices.filter(([t,k])=>(t+' '+k).toLowerCase().includes(q))){
      const b=make('button',{type:'button',tabIndex:-1,id:'btItem'+matches.childElementCount});
      b.setAttribute('role','option');if(icon)b.append(make('img',{src:icon,alt:''}));
      b.append(make('span',{},title),make('small',{},kind));b.onclick=()=>{pal.close();run()};matches.append(b)
    }
    if(!matches.children.length)matches.append(make('p',{},'No matches. Try “focus” or “tabs”.'));
    highlight()
  }
  function palette(){
    if(zen)toggleZen();if(dlg.open)dlg.close();
    if(pal.open){pal.close();return}
    pal.showModal();field.value='';results();field.focus()
  }
  if(!/Mac/i.test(navigator.platform||''))$('#btFind span').textContent='Alt K';
  $('#btFind').onclick=e=>{e.stopPropagation();palette()};
  field.oninput=results;
  field.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();matches.children[active]?.click()}
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();const n=matches.children.length;active=(active+n+(e.key==='ArrowDown'?1:-1))%n;highlight()
    }
  };
  window.addEventListener('keydown',e=>{
    if(e.isComposing||document.querySelector('dialog[open]:not(#btPalette):not(#btStudio),.notes-overlay:not([hidden])'))return;
    if(e.altKey&&e.code==='KeyK'){e.preventDefault();e.stopPropagation();palette()}
    if((e.altKey&&e.code==='KeyZ')||(zen&&e.key==='Escape')){e.preventDefault();e.stopPropagation();pal.close();toggleZen()}
    if(zen&&e.key==='/'&&!e.altKey){e.preventDefault();toggleZen();app.focusSearch()}
  },true);
  db.onChange(ch=>{
    if(ch.btLook){look=readLook(ch.btLook.newValue);style();drawLook()}
    if(ch.state && dlg.open && panel==='look')requestAnimationFrame(drawLook);
    if(ch.btTimer){timer={...focusDefaults,...ch.btTimer.newValue};tick()}
    if(ch.btSpaces){spaces=ch.btSpaces.newValue||[];if(panel==='tabs'&&!draft)drawSpaces()}
    if(ch.btAccess&&panel==='privacy')readAccess().then(drawAccess)
  });
  style();tick();drawLook();
  return {open,drawLook,refreshMode:live.refresh,still:live.still,clearVideos:live.clear,live};
}
