// B2448: looks for places where a road steps aside and goes on alike: its line as it is drawn, after the page has pushed forks and carriageways
// apart (tile-prep-rules.js joinStreets). dev/road-lines.mjs walks along that line and so cannot see it. It looks at the tiles where two archives
// meet, for there one road comes in two ways of cutting, and at as many others at random. Plain node, no heights.
// node dev/road-jogs.mjs [--at i,j;i,j…] [--others 4000] [--most 1e9] [--seed 1] [--top 30] [--json out.json]
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
process.env.OFFLINE='1'
const {data,archiveTiles,ruralTiles,tileOrigin}=await import('../server/geo.mjs')
const {joinStreets}=await import('../public/tile-prep-rules.js')
const LEAST=1.5 // metres aside within 20
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
// The jogs of a line: {x, z, aside}. Before and after it runs the same way, give or take what an even bend would turn.
export function jogs(line,least=LEAST){
  const cum=[0];for(let k=1;k<line.length;k++)cum.push(cum[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]))
  const L=cum.at(-1),out=[];let k=1;const at=s=>{while(k>1&&cum[k-1]>s)k--;while(k<line.length-1&&cum[k]<s)k++;const f=(s-cum[k-1])/(cum[k]-cum[k-1]||1);return [line[k-1][0]+(line[k][0]-line[k-1][0])*f,line[k-1][1]+(line[k][1]-line[k-1][1])*f]}
  for(let s=30;s<=L-30;s+=2){
    const a=at(s-30),b=at(s-10),c=at(s+10),d=at(s+30),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,m=Math.hypot(d[0]-c[0],d[1]-c[1])||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,vx=(d[0]-c[0])/m,vz=(d[1]-c[1])/m
    const turn=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz);if(Math.abs(turn)>.35)continue
    const aside=Math.abs(ux*(c[1]-b[1])-uz*(c[0]-b[0])-20*Math.sin(turn/2)),last=out.at(-1);if(aside<least)continue
    if(last&&s-last.s<40){if(aside>last.aside)Object.assign(last,{s,x:at(s)[0],z:at(s)[1],aside})}else out.push({s,x:at(s)[0],z:at(s)[1],aside})
  }
  return out
}
// The roads of a tile as they are driven, pieces strung together, and as they were sent.
export async function look(i,j){
  const d=await data('tile',i,j),n=d.ways.length,sent=[...d.ways,...d.reach||[]],was=sent.map(w=>w.line.map(p=>p.slice())),t=joinStreets(sent,n,d.beyond||[],[i*300,j*300]),ways=t.ways.map((w,k)=>({w,was:was[k]})).filter(q=>q.w.width>=5&&q.w.line.length>1&&!q.w.passage)
  const inside=(x,z)=>Math.abs(x-i*300)<150&&Math.abs(z-j*300)<150,used=new Set(),out=[]
  const strung=of=>{
    used.clear();const roads=[]
    for(const q of ways)if(!used.has(q)){
      let line=of(q).slice();used.add(q);const names=q.w
      for(const end of [1,0])for(;;){
        const p=end?line.at(-1):line[0],b=end?line.at(-2):line[1],l=Math.hypot(p[0]-b[0],p[1]-b[1])||1;let best=.9,next=null
        for(const o of ways)if(!used.has(o))for(const m of [of(o),[...of(o)].reverse()])if(key(m[0])===key(p)){const r=Math.hypot(m[1][0]-m[0][0],m[1][1]-m[0][1])||1,c=((m[1][0]-m[0][0])*(p[0]-b[0])+(m[1][1]-m[0][1])*(p[1]-b[1]))/l/r;if(c>best){best=c;next=[o,m]}}
        if(!next)break
        used.add(next[0]);line=end?[...line,...next[1].slice(1)]:[...next[1].slice(1).reverse(),...line]
      }
      roads.push({line,w:names})
    }
    return roads
  }
  // What the map itself has crooked, as round an island, is none of ours.
  const map=strung(q=>q.was).flatMap(r=>jogs(r.line,LEAST*.6))
  for(const r of strung(q=>q.w.line))for(const q of jogs(r.line))if(inside(q.x,q.z)&&!map.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<30))out.push({x:Math.round(q.x),z:Math.round(q.z),aside:+q.aside.toFixed(1),name:(r.w.name||'-')+' '+r.w.width,oneway:!!r.w.oneway,tile:i+','+j})
  return out
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},top=+opt('top',30)
  let list=opt('at',null)?.split(';').map(p=>p.split(',').map(Number)),seams=0
  if(!list){
    const all=new Map();for await(const [i,j,t] of archiveTiles(ruralTiles()))if(t.ways?.some(w=>w.width>=5))all.set(i+','+j,tileOrigin(i,j))
    const meet=[],rest=[];for(const [k,o] of all){const [i,j]=k.split(',').map(Number);let m=false;for(let u=-1;u<=1&&!m;u++)for(let v=-1;v<=1;v++)if((u||v)&&(all.get((i+u)+','+(j+v))??o)!==o){m=true;break};(m?meet:rest).push([i,j])}
    let s=+opt('seed',1);const rnd=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,n=+opt('others',4000),most=+opt('most',1e9)
    while(meet.length>most)meet.splice(Math.floor(rnd()*meet.length),1)
    seams=meet.length;for(let k=0;k<n;k++)meet.push(rest[Math.floor(rnd()*rest.length)]);list=meet
  }
  const found=[];let done=0;for(const [i,j] of list){try{found.push(...await look(i,j))}catch(e){console.error(i,j,e.message)}if(++done%2000===0)console.error(done+' of '+list.length)}
  const two=found.filter(q=>!q.oneway)
  console.log(list.length+' tiles, '+seams+' of them where two archives meet: '+found.length+' places where a road steps '+LEAST+' m or more aside, '+two.length+' of them on two-way roads')
  for(const q of two.sort((a,b)=>b.aside-a.aside).slice(0,top))console.log('  '+q.x+','+q.z+'  '+q.aside+' m  '+q.name+'  ('+q.tile+')')
  if(opt('json',null))writeFileSync(opt('json'),JSON.stringify(found))
  process.exit()
}
