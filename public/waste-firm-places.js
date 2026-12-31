// B2108: where a player's own waste firm works: its yard, its customers' bins and the way between them. The customers stand at stops of the
// bin lorry's rounds (waste-places.js), their bins beside the wall, a little aside of those the job puts there. The streets between them
// are waste-ways.js, made by tools/waste-ways.mjs, which looks at every bin's place too.
import {places as stops} from './waste-places.js'
import {tip,at,round,dice,length,troubles,good} from './waste-rules.js'
import {weight} from './waste-bin-rules.js'
import {toWorld} from './props-rules.js'
import {nodes,edges,ends} from './waste-ways.js'

// kind: maja (a housing association), pood (a shop), resto (a place to eat); bins: how many are full after `every` days; u: where the first
// of them stands along the wall, from the place of the job's bin; kerb: metres to the right of the middle where the lorry stands, in a street
// that others use.
const row=(id,kind,bins,every,district,address,n=0,side=-1,kerb=0)=>{
  const d=stops.find(q=>q.id===district),q=d.stops.filter(q=>q.address===address)[n]
  return {id,kind,bins,every,district,area:d.name,address,x:q.x,z:q.z,a:q.a,lorry:{x:q.lorry[0]+Math.cos(q.lorry[2])*kerb,z:q.lorry[1]-Math.sin(q.lorry[2])*kerb,a:q.lorry[2]},way:q.way,side}
}
export const places=[
  row('sobralik','maja',4,3,'kuuli','Punane 65'),row('labidas','maja',3,3,'kuuli','Vilisuu 13'),row('viigipuu','maja',4,3,'kuuli','Taevakivi 7'),row('kohver','pood',3,2,'kuuli','Osmussaare 1'),
  row('kruvi','pood',3,2,'paneeli','Paneeli 2/1'),row('pakk','pood',4,2,'paneeli','Peterburi tee 92d'),row('praad','resto',2,1,'paneeli','Peterburi tee 92e'),row('viies','maja',4,3,'paneeli','Osmussaare 10'),
  row('kivi','maja',4,3,'mustakivi','Mahtra 72'),row('raama','pood',2,2,'mustakivi','Mahtra 10'),row('kook','resto',2,1,'mustakivi','Kivila 22'),row('tuvi','maja',3,3,'mustakivi','Mahtra 50'),
  row('linna','pood',4,2,'karberi','Linnamäe tee 34'),row('kala','resto',2,1,'karberi','Linnamäe tee 24'),row('lift','maja',4,3,'karberi','Kristjan Kärberi 36'),
  row('taht','pood',4,2,'laagna','Tähesaju tee 5'),row('supp','resto',2,1,'laagna','Virbi 12'),row('saun','maja',3,3,'laagna','Arbu 9',0,-1,1.5)
]
export const byId=Object.fromEntries(places.map(p=>[p.id,p])),isPlace=id=>typeof id==='string'&&Object.hasOwn(byId,id)
export const GAP=.8
// The j-th bin of a customer, its back to the wall.
export const binAt=(p,j)=>{const u=p.side*(GAP+j*GAP);return {...toWorld(p.x,p.z,p.a,u,0),a:p.a+Math.PI}}

// ---- The yard, open ground by Silde street: u to the right, v towards the street.
export const yard={name:'Oma õu',street:'Silde',x:6109.07,z:1097.36,a:1.9100,len:34,wide:30,reach:24}
export const inYard=(u,v,a=0)=>at(yard,u,v,a)
export const toYard=(x,z)=>{const dx=x-yard.x,dz=z-yard.z,c=Math.cos(yard.a),s=Math.sin(yard.a);return [dx*c-dz*s,dx*s+dz*c]}
export const bayAt=k=>inYard(-9+k*4.6,1,Math.PI) // the lorries, their noses to the street
export const gate=inYard(0,17)

// ---- The way between two of them ('yard', 'tip' or a customer) over the streets, one-way ones too: {m, line}. Kept: the same few are asked again and again.
const next=new Map(),known=new Map()
{const add=(a,b,m,line)=>{if(!next.has(a))next.set(a,[]);next.get(a).push([b,m,line])};for(const [a,b,m,line,both] of edges){add(a,b,m,line);if(both)add(b,a,m,[...line].reverse())}}
export function way(from,to){
  const key=from+'>'+to;let w=known.get(key);if(w)return w
  const s=ends[from],e=ends[to],best=new Map([[s,0]]),back=new Map(),open=[s]
  while(open.length){
    let k=0;for(let i=1;i<open.length;i++)if(best.get(open[i])<best.get(open[k]))k=i
    const n=open.splice(k,1)[0];if(n===e)break
    for(const q of next.get(n)||[]){const d=best.get(n)+q[1];if(d<(best.get(q[0])??1e9)){if(!open.includes(q[0]))open.push(q[0]);best.set(q[0],d);back.set(q[0],[n,q])}}
  }
  const legs=[];for(let n=e;n!==s&&back.has(n);n=back.get(n)[0])legs.unshift(back.get(n))
  const line=[nodes[s]];for(const [,q] of legs)line.push(...q[2]||[],nodes[q[0]])
  w={m:from===to?0:Math.round(best.get(e)??0),line};known.set(key,w);return w
}
export const metres=(from,to)=>way(from,to).m
// The customers in the shortest order from the yard to the tip, and how long the round is with the way home. Few of them: every order that
// could still be shorter is looked at; many: always on to the nearest, then turned round where that helps.
export function tour(ids){
  const list=[...ids].sort();let best=null,left=20000
  const go=(at,rest,done,m)=>{
    if(best&&m>=best.m||--left<0&&best)return
    if(!rest.length){const all=m+metres(at,'tip');if(!best||all<best.m)best={ids:done,m:all};return}
    for(const id of [...rest].sort((a,b)=>metres(at,a)-metres(at,b)))go(id,rest.filter(q=>q!==id),[...done,id],m+metres(at,id))
  }
  const key='tour:'+list.join();let r=known.get(key);if(r)return r
  if(!list.length)return {ids:[],m:0}
  go('yard',list,[],0);r={ids:best.ids,m:best.m+metres('tip','yard')};if(known.size>3000)known.clear();known.set(key,r);return r
}
export const lineOf=ids=>{const all=['yard',...ids,'tip','yard'],out=[];for(let i=1;i<all.length;i++)out.push(...way(all[i-1],all[i]).line);return out}
export {tip}

// ---- A round of the bin lorry, the same on the server and every page: Kolm Kotti's from its number alone (waste-rules.js), one of a player's
// firm from the customers on it. run: {seed, cold, own: {ids, bins, colour, …}}.
const greys=[0x3d4a3f,0x2f3b46,0x5a5f63]
export function dealt({seed,cold=false,own=null}){
  if(!own)return round(seed,{cold})
  const r=dice(seed),odd=[...troubles].sort((a,b)=>mark(seed,a)-mark(seed,b)),where=own.ids.map((_,i)=>i).sort((a,b)=>mark(seed,'s'+a)-mark(seed,'s'+b)).slice(0,Math.min(2,own.ids.length-1))
  const stops=own.ids.map((id,k)=>{const p=byId[id];return {id,address:p.address,x:p.x,z:p.z,a:p.a,way:p.way,lorry:[p.lorry.x,p.lorry.z,p.lorry.a],i:k,trouble:where.includes(k)?odd[where.indexOf(k)]:''}}),bins=[]
  stops.forEach((q,k)=>{for(let j=0;j<own.bins[k];j++){
    const b=binAt(byId[q.id],j);bins.push({stop:k,x:b.x,z:b.z,a:b.a,kg:weight(.72+.28*r()),squeak:q.trouble==='naaber'&&!j||r()<.18,colour:greys[Math.floor(r()*greys.length)],trouble:j?'':q.trouble==='kass'||q.trouble==='kinni'?q.trouble:'',find:''})
  }})
  if(r()<.6)bins[Math.floor(r()*bins.length)].find=good[Math.floor(r()*good.length)][0]
  return {seed,district:'',name:own.name||'',cold,stops,bins,long:length(stops)}
}
const mark=(seed,k)=>{let h=seed>>>0;for(const c of k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return (h^h>>>13)>>>0}
