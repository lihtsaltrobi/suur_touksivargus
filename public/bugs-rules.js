// B1455: a bug report about something picked in the game. Only what the player sees in the preview before
// sending goes to the server: the description, what was picked and where, the view and the game's version.
// No name, no player id and no picture. The server keeps the last ones (server/bugs.mjs), readable at /bugs.

export const kept=500,gap=15000,shortest=5,longest=600
const words=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,max):''
const num=(v,lim)=>Number.isFinite(v)&&Math.abs(v)<=lim?Math.round(v*10)/10:undefined

// The report as the server takes it, or null. Unknown fields are dropped.
export function clean(r){
  if(!r||typeof r!=='object')return null
  const text=words(r.text,longest)
  if(text.length<shortest)return null
  const out={text,what:words(r.what,80)||'Koht',room:words(r.room,24)||'city',street:words(r.street,60),build:/^[\w.-]{1,40}$/.test(r.build)?r.build:'?'}
  for(const k of ['x','y','z'])out[k]=num(r[k],2e6)
  if(out.x===undefined||out.z===undefined)return null
  if(out.y===undefined)delete out.y
  if(Array.isArray(r.view)&&r.view.length===4&&r.view.every(Number.isFinite))out.view=r.view.map((v,i)=>i<3?Math.round(v*10)/10:Math.round(v*100)/100)
  return out
}

// What the picked thing is called: chain is the hit object and its parents, nearest first, each as
// {name, walker, shell, me, player}; ground tells whether the point lies on the ground, and road whether on a way;
// house whether it lies in a house's walls. Who or what a part belongs to counts before the part's own name,
// and only names written for people (a capital first) are shown, not inner ones like 'outline'.
export function describe(chain,{ground=false,road=false,house=false,labels={}}={}){
  if(chain.some(o=>o.me))return 'Sinu tegelane'
  if(chain.some(o=>o.player))return 'Teine mängija' // never the name
  for(const o of chain){
    if(o.walker)return 'Jalakäija'
    if(o.shell)return 'Sõiduk: '+(labels[o.shell]||o.shell)
  }
  const named=chain.find(o=>/^[A-ZÕÄÖÜŠŽ]/.test(o.name?.trim()||''))
  if(named)return words(named.name,80)
  if(house)return 'Maja'
  if(ground)return road?'Tee':'Maapind'
  return 'Objekt'
}
// The preview: every line that goes to the server, in words.
export function preview(r){
  const at=[r.street,`x ${r.x}, z ${r.z}`+(r.y!==undefined?`, kõrgus ${r.y}`:'')].filter(Boolean).join(' · ')
  return [
    ['Kirjeldus',r.text||'(kirjuta, mis on valesti)'],
    ['Valitud',r.what],
    ['Koht',(r.room&&r.room!=='city'?r.room+' · ':'')+at],
    ['Vaade',r.view?`kaamera x ${r.view[0]}, kõrgus ${r.view[1]}, z ${r.view[2]}, suund ${Math.round(r.view[3]*180/Math.PI)}°`:'–'],
    ['Versioon',r.build]
  ]
}
// The direction the camera looks, as an angle (radians, 0 north, clockwise) for the report's view.
export const bearing=(dx,dz)=>Math.round(((Math.atan2(dx,-dz)+2*Math.PI)%(2*Math.PI))*100)/100
