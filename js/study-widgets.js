// Local calendar arithmetic keeps the count stable on daylight-saving days.
export const localDay=(d=new Date())=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
export function streak(days,today=localDay()){
  const checked=new Set(days);
  let cursor=checked.has(today)?today:today-1,count=0;
  while(checked.has(cursor--))count++;
  return count
}
const art=path=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
function tickDay(node,callback){
  let day=localDay();callback(day);
  const id=setInterval(()=>{if(!node.isConnected){clearInterval(id);return}
    if(!document.hidden&&localDay()!==day){day=localDay();callback(day)}
  },30000)
}
function editTitle(el,data,api){
  el.value=data.name||'';
  el.oninput=()=>{data.name=el.value;api.save()};
  el.onkeydown=e=>{if(e.key==='Enter')el.blur()}
}
export const studyWidgets={
  deadline:{
    name:'Countdown',description:'Days until an exam, trip or deadline. Pick a date and label it.',
    icon:art('M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-8 3v5m-2-3h4'),
    size:'4x2',sizes:['4x2','4x4'],create:()=>({name:'',date:''}),
    mount(body,w,api){
      const d=w.data;
      body.innerHTML='<div class="bt-study"><input type="text" maxlength="60" aria-label="Event name" placeholder="Name your event"><strong></strong><input type="date" aria-label="Event date"></div>';
      const [title,date]=body.querySelectorAll('input'),value=body.querySelector('strong');
      editTitle(title,d,api);date.value=d.date||'';
      function draw(day){
        const days=Date.parse(date.value+'T00:00:00Z')/86400000-day;
        value.textContent=!Number.isFinite(days)?'Choose a date':!days?'Today':Math.abs(days)+(Math.abs(days)===1?' day':' days')+(days>0?' left':' ago')
      }
      date.onchange=()=>{d.date=date.value;api.save();draw(localDay())};tickDay(body,draw)
    }
  },
  habit:{
    name:'Habit tracker',description:'Check in daily, fill in the past week and build a streak.',
    icon:art('M4 12l5 5L20 6'),size:'4x2',sizes:['4x2','4x4'],create:()=>({name:'',days:[]}),
    mount(body,w,api){
      const d=w.data;if(!Array.isArray(d.days))d.days=[];
      body.innerHTML='<div class="bt-study"><input type="text" maxlength="60" aria-label="Habit name" placeholder="Name a daily habit"><div class="bt-week"></div><span></span></div>';
      const week=body.querySelector('.bt-week'),summary=body.querySelector('span');
      editTitle(body.querySelector('input'),d,api);
      function draw(today){
        week.replaceChildren();
        for(let day=today-6;day<=today;day++){
          const when=new Date(day*86400000),label=when.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
          const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);
          b.setAttribute('aria-pressed',d.days.includes(day));b.classList.toggle('current',day===today);
          b.textContent=d.days.includes(day)?'✓':when.toLocaleDateString(undefined,{weekday:'narrow',timeZone:'UTC'});
          b.onclick=()=>{d.days=d.days.includes(day)?d.days.filter(x=>x!==day):[...d.days,day];api.save();draw(localDay());week.children[day-today+6]?.focus()};
          week.append(b)
        }
        const n=streak(d.days,today);
        summary.textContent=n+'-day streak  ·  '+(d.days.includes(today)?'Done today':'Tap today to check in')
      }
      tickDay(body,draw)
    }
  }
};
