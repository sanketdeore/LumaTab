import {paintRange} from './material.js';
// The existing appearance is unchanged for older profiles until a control is used.
export const clockOptions = Object.freeze({
  clockGlass:false, clockFixed:false, clockPixels:260, glassBlur:10,
  glassEdge:1.5, glassTint:42, clockFront:false,
});
export const listOptions = Object.freeze({pickerView:'grid',pickerSize:52,pickerGap:4});
const range = (v,lo,hi,d) => Number.isFinite(v) ? Math.min(hi,Math.max(lo,v)) : d;
export function cleanLook(st) {
  for (const key of ['clockGlass','clockFixed','clockFront']) st[key] = st[key] === true;
  st.clockPixels = Math.round(range(st.clockPixels,60,480,clockOptions.clockPixels));
  st.glassBlur = range(st.glassBlur,0,30,clockOptions.glassBlur);
  st.glassEdge = range(st.glassEdge,0,4,clockOptions.glassEdge);
  st.glassTint = range(st.glassTint,10,90,clockOptions.glassTint);
  st.pickerView = st.pickerView === 'list' ? 'list' : 'grid';
  st.pickerSize = Math.round(range(st.pickerSize,28,76,listOptions.pickerSize));
  st.pickerGap = Math.round(range(st.pickerGap,0,20,listOptions.pickerGap));
  return st;
}

// The SVG text and the visible HTML digits share the same font, letter spacing and
// baseline. Clip only the backdrop blur so clear counters and gaps stay transparent.
export function mountClock(el) {
  const digits = el.querySelector('#clockDigits');
  const baseline = el.querySelector('#clockBaseline');
  const outline = el.querySelector('#clockOutline');
  let pending = false;
  function update() {
    if (!document.body.classList.contains('liquid-time') || pending) return;
    pending = true;
    requestAnimationFrame(()=>{
      pending = false;
      if (!document.body.classList.contains('liquid-time')) return;
      const x = String(baseline.offsetLeft), y = String(baseline.offsetTop);
      if (outline.textContent !== digits.textContent) outline.textContent = digits.textContent;
      if (outline.getAttribute('x') !== x) outline.setAttribute('x', x);
      if (outline.getAttribute('y') !== y) outline.setAttribute('y', y);
    });
  }
  new ResizeObserver(update).observe(el);
  document.fonts?.ready.then(update);
  window.addEventListener('resize',update);
  function apply(st) {
    const body = document.body, style = el.style;
    body.classList.toggle('liquid-time',st.clockGlass && !st.clockMini);
    body.classList.toggle('pixel-time',st.clockFixed && !st.clockMini);
    body.classList.toggle('clock-front',st.clockFront && !st.clockMini);
    style.setProperty('--time-px', st.clockPixels+'px');
    style.setProperty('--lens-blur', st.glassBlur+'px');
    style.setProperty('--lens-edge', st.glassEdge+'px');
    el.querySelector('#glRimBlur').setAttribute('stdDeviation', String(st.glassEdge));
    el.classList.toggle('no-edge',st.glassEdge===0);
    style.setProperty('--lens-alpha', st.glassTint+'%');
    update();
  }
  return {apply,update,set(text){digits.textContent=text;update();}};
}

export function pickerLayout(st) {
  const sheet = document.getElementById('addSheet');
  sheet.dataset.view = st.pickerView;
  sheet.style.setProperty('--pick-size',st.pickerSize+'px');
  sheet.style.setProperty('--pick-gap',st.pickerGap+'px');
  for(const b of sheet.querySelectorAll('[data-pick-view]'))
    b.setAttribute('aria-pressed',String(st.pickerView===b.dataset.pickView));
  document.getElementById('pickerSize').value = String(st.pickerSize);
  paintRange(document.getElementById('pickerSize'));
  document.getElementById('pickerOut').textContent = st.pickerSize+'px';
}

export function mountPicker(settings,save,refresh) {
  const sheet = document.getElementById('addSheet');
  const size = document.getElementById('pickerSize');
  const search = document.getElementById('pickerFind');
  for (const b of sheet.querySelectorAll('[data-pick-view]')) b.onclick = () => {
    settings().pickerView=b.dataset.pickView;
    pickerLayout(settings()); save(); refresh();
  };
  size.oninput=()=>{settings().pickerSize=+size.value;pickerLayout(settings());save();};
  size.onchange=refresh;
  function filter() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    for (const item of sheet.querySelectorAll('#popGrid .pop-item')) {
      const name = item.querySelector('.pop-name').textContent;
      item.hidden = ![name,item.dataset.host||''].some(text=>text.toLowerCase().includes(q));
      if(!item.hidden)shown++;
    }
    document.getElementById('pickerEmpty').hidden = !!shown;
  }
  search.oninput=filter;
  return {reset(){search.value='';pickerLayout(settings());},filter};
}
