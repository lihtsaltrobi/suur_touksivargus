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
// jolt in metres (view.js G.shake), stop: hit-stop in ms (frames not drawn).
export function effect(level,kind,head=false){
  const l=known(level),taken=kind==='taken'
  const base={level:l,kind:taken?'taken':'landed',flash:false,shards:0,stars:0,shake:0,stop:0,size:0,colors:[]}
  if(l==='off')return base
  if(l==='modest')return {...base,flash:taken}
  return {...base,flash:taken,shards:(taken?10:14)+(head?6:0),stars:head?4:3,shake:taken?.3:.15,stop:60,size:head?1.3:1,colors}
}
