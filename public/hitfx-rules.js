// B879: how loud a hit looks on your own screen. Per browser (localStorage 'hitfx'),
// never sent to others. No blood in any level: the strong one is stars and shards.
export const levels=['off','modest','strong']
export const labels={off:'Väljas',modest:'Tagasihoidlik',strong:'Tugev'}
export const known=v=>levels.includes(v)?v:'modest'
export const nextLevel=v=>levels[(levels.indexOf(known(v))+1)%levels.length]
// Bright cartoon colours, nothing red enough to read as blood.
const colors=[0xffe14a,0x4ad8ff,0xff8a2a,0xffffff,0xb46bff]
// What one hit shows. kind is 'taken' (you were hit) or 'landed' (you hit something).
// flash: the red edge vignette, shards and stars: 3D burst pieces, shake: camera
// jolt in metres (view.js G.shake), stop: hit-stop in ms (the game at 5 % speed, B1636).
// B1168 (M100): a hit you land also marks the crosshair (mark: 'body', or 'head', bigger and yellow) and ticks
// (tick: a short click, higher for a headshot), from the modest level up.
export function effect(level,kind,head=false){
  const l=known(level),taken=kind==='taken'
  const base={level:l,kind:taken?'taken':'landed',flash:false,shards:0,stars:0,shake:0,stop:0,size:0,colors:[],mark:'',tick:false}
  if(l==='off')return base
  const marked={...base,flash:taken,mark:taken?'':head?'head':'body',tick:!taken}
  if(l==='modest')return marked
  return {...marked,shards:(taken?10:14)+(head?6:0),stars:head?4:3,shake:taken?.3:.15,stop:60,size:head?1.3:1,colors}
}
