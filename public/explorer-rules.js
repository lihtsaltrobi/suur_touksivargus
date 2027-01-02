// B2102: the explorer (Avastaja): which streets of Estonia one has been on. Pure, for the server (server/explorer.mjs), the
// page (explorer.js) and the tests.

export const ON=15        // metres one must go along a street before it counts: crossing one is not a visit
export const FASTEST=90   // m/s between two looks: more is a teleport, not a way
export const marks=[10,25,50,75,100] // of a settlement's streets, in per cent: worth a word
export const rounds=[10,50,100,250,500,1000,2500,5000,10000,15000,20000] // streets in all: worth a word

// linn, alev, alevik or küla: the official names carry the kind, a town's name stands alone.
export const kindOf=name=>/ (küla|alevik|alev)$/.exec(name)?.[1]||'linn'
export const shortOf=name=>name.replace(/^pilt:| (küla|alevik|alev)$/g,'')
// Whole per cent, and 100 only when nothing is missing.
export const part=(n,of)=>!of?0:n>=of?100:Math.min(99,Math.floor(n/of*100))
// As it is shown: a tenth while it is little, so that the first streets of a big town are seen.
export const share=(n,of)=>(n>0&&n/of<.1?Math.max(.1,Math.floor(n/of*1000)/10).toFixed(1).replace('.',',').replace(',0',''):part(n,of))+' %'
// The mark of a settlement that n streets have just reached, or 0. Small ones have only the last.
export function markAt(n,of){
  if(n===of)return 100
  if(of<20)return 0
  for(const m of marks)if(m<100&&n===Math.ceil(of*m/100))return m
  return 0
}
export const roundAt=n=>rounds.includes(n)?n:0

// ---- What a whole town brings: its badge on the back and its name under one's own, and a little money, once ever.
// Villages (many of one or two streets) are only told.
export const prized=name=>kindOf(name)!=='küla'
export const prizeOf=(name,of)=>prized(name)?Math.max(20,Math.min(1000,2*of)):0
// B2411: 'pilt:Saaremaa' is the title of who has a picture of every known place of a county (sight-rules.js).
export const titleOf=name=>(name.startsWith('pilt:')?'Piltnik · ':'Avastaja · ')+shortOf(name)

// The badge: a shield of the game's own (no town's real arms): two colours, a division and the first letter, all from the name.
const paints=['#1d4f91','#b3262e','#1f7a4d','#6b3fa0','#c9581c','#0f7c86','#8a1c4a','#36454f'],pales=['#ffffff','#ffca28','#f3e6c4','#bfe3ff']
const seedOf=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return (h^h>>>15)>>>0}
export function badgeOf(name){
  const h=seedOf(name)
  return {dark:paints[h%paints.length],pale:pales[(h>>>4)%pales.length],shape:(h>>>8)%5,letter:[...shortOf(name)][0].toUpperCase(),gold:name==='Tallinn'}
}

// ---- Lines as the server sends them: [x,z,dx,dz…], each point as the step from the one before.
export function pointsOf(flat){const out=[];let x=0,z=0;for(let k=0;k<flat.length;k+=2)out.push([x+=flat[k],z+=flat[k+1]]);return out}
// How far a street is from a place, and its nearest point: [metres, x, z].
export function nearest(lines,x,z){
  let best=[Infinity,0,0]
  for(const flat of lines){
    let a=flat[0],b=flat[1]
    for(let k=2;k<flat.length;k+=2){
      const dx=flat[k],dz=flat[k+1],f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-a-dx*f,z-b-dz*f)
      if(d<best[0])best=[d,a+dx*f,b+dz*f]
      a+=dx;b+=dz
    }
  }
  return best
}
