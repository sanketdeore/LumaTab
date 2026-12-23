// The same allowlist is used at boot, on restore and when another tab edits Studio.
export const lookDefaults = Object.freeze({
  scheme:'system', theme:'pearl', dial:'soft', blur:22, density:48, shade:8,
  lift:true, depth:false, quiet:false, solid:false
});
export const tints = Object.freeze({pearl:'Pearl',ocean:'Lagoon',rose:'Dusk',graphite:'Graphite'});
export function readLook(raw) {
  const v = raw && typeof raw === 'object' ? raw : {};
  const bounded = (key,max) => Number.isFinite(v[key])
    ? Math.max(0,Math.min(max,Math.round(v[key]))) : lookDefaults[key];
  return {
    scheme:['light','dark','system'].includes(v.scheme) ? v.scheme : 'system',
    theme:typeof v.theme === 'string' && Object.hasOwn(tints,v.theme) ? v.theme : 'pearl',
    dial:['soft','tall','print'].includes(v.dial) ? v.dial : 'soft',
    blur:bounded('blur',40), density:bounded('density',100), shade:bounded('shade',65),
    lift:v.lift!==false, depth:v.depth===true, quiet:v.quiet===true, solid:v.solid===true
  };
}
export function resolvedScheme(preference,dark) {
  return preference === 'system' ? (dark ? 'dark' : 'light') : preference;
}

export function paintRange(input) {
  const ratio = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min));
  input.style.setProperty('--fill',ratio * 100 + '%');
}

// Only the element under a fine pointer gets a moving reflection. No idle loop,
// global style recalculation, canvas sampling or reads from the user's photo.
export function bindHighlights(disabled) {
  const fine = matchMedia('(any-pointer: fine)');
  for (const el of document.querySelectorAll('.dock,.profiles,.sr-bar,.topbar .round-btn,#btFocus')) {
    let frame=0, x=0, y=0;
    function clear(){
      cancelAnimationFrame(frame); frame=0;
      el.style.removeProperty('--gl-x'); el.style.removeProperty('--gl-y');
    }
    el.addEventListener('pointermove',e=>{
      if (!fine.matches || disabled() || e.pointerType==='touch' || e.buttons) return;
      x=e.clientX; y=e.clientY;
      if (frame) return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const r=el.getBoundingClientRect();
        el.style.setProperty('--gl-x',Math.round(x-r.left)+'px');
        el.style.setProperty('--gl-y',Math.round(y-r.top)+'px');
      });
    },{passive:true});
    el.addEventListener('pointerleave',clear);
    el.addEventListener('pointercancel',clear);
  }
}
