// B2448: walks every road of Estonia in the archives (5 m and wider) and counts where it changes without a reason from one piece to the next:
// the width, the lines down its middle, the surface, and the same piece drawn in two ways by two tiles. Pieces are paired as a driver goes on
// (server/curves.mjs pairs()). A reason is another road at that node, a bridge, or lanes that begin or end there. Plain node, no heights asked.
// node dev/road-census.mjs [--box i0,j0,i1,j1] [--top 12] [--only town|country] [--json out.json]
import {writeFileSync} from 'node:fs'
process.env.OFFLINE='1'
const {archiveTiles,ruralTiles,mapWays,bundled}=await import('../server/geo.mjs')
const {pairs}=await import('../server/curves.mjs')
const {laneMarks,lanesOf}=await import('../public/traffic.js')
const {look}=await import('../public/road-surface.js')

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const box=opt('box',null)?.split(',').map(Number),top=+opt('top',8),only=opt('only',null)
const key=([x,z])=>x.toFixed(1)+','+z.toFixed(1),len=l=>l.reduce((s,p,k)=>k?s+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0)
const paved=w=>look(w).paved&&look(w).lined,lines=w=>w.width>=6&&paved(w)?laneMarks(w).length:0
const LEAST=.4 // metres: street-edge-rules.js FLARE.least
const sum={tiles:0,roads:0,km:0,joints:0},found={}
const note=(what,at,say)=>{const q=found[what]??={count:0,at:[]};q.count++;if(q.at.length<400)q.at.push([Math.round(at[0]),Math.round(at[1]),say])}
const seen=new Map(),where=w=>w.rural?'country':'town'
function* keys(){if(box)for(let i=box[0];i<=box[2];i++)for(let j=box[1];j<=box[3];j++)yield [i,j]}
const tiles=box?keys():archiveTiles(ruralTiles())
for await(const [i,j] of tiles){
  if(box&&!bundled(i,j))continue
  sum.tiles++
  const ways=(await mapWays(i,j)).filter(w=>w.width>=5&&w.line.length>1&&!w.passage&&!w.off&&!w.under),nodes=new Map()
  for(const w of ways){
    const a=key(w.line[0]),b=key(w.line.at(-1)),id=a<b?a+';'+b+';'+w.line.length:b+';'+a+';'+w.line.length,drawn=w.width+'|'+lanesOf(w)+'|'+(w.surface||'asphalt'),had=seen.get(id)
    if(had===undefined){seen.set(id,drawn);sum.roads++;sum.km+=len(w.line)/1000}
    else if(had!==drawn&&had!==''){note('two tiles draw it differently, '+where(w),w.line[0],(w.name||'-')+' '+had+' / '+drawn);seen.set(id,'')}
    w.line.forEach((p,k)=>{
      if(Math.round(p[0]/300)!==i||Math.round(p[1]/300)!==j)return
      const q=key(p);let e=nodes.get(q);if(!e)nodes.set(q,e={p,ends:[],arms:[]})
      for(const m of [k-1,k+1])if(w.line[m]){const l=Math.hypot(w.line[m][0]-p[0],w.line[m][1]-p[1])||1,v={way:w,start:!k,out:[(w.line[m][0]-p[0])/l,(w.line[m][1]-p[1])/l]};(k&&k<w.line.length-1?e.arms:e.ends).push(v)}
    })
  }
  for(const {p,ends,arms} of nodes.values()){
    if(ends.length<2)continue
    const next=pairs(ends,arms),others=ends.length+arms.length>2
    ends.forEach((e,k)=>{
      const o=next[k];if(typeof o==='number'||ends.indexOf(o)<k)return
      const a=e.way,b=o.way,place=where(a)==='town'||where(b)==='town'?'town':'country';if(only&&only!==place)return
      sum.joints++
      if(a.bridge||b.bridge||!!a.oneway!==!!b.oneway)return
      const lanes=lanesOf(a)!==lanesOf(b)||!!a.turns!==!!b.turns||!!a.cycle!==!!b.cycle
      const say=(a.name||b.name||'-')+' '+a.width+(a.surface?' '+a.surface:'')+' / '+b.width+(b.surface?' '+b.surface:'')
      const by=others?'a junction':lanes?'lanes':'nothing'
      if(Math.abs(a.width-b.width)>=LEAST)note('width, '+place+', '+by+(a.name!==b.name?', another name':''),p,say)
      if(paved(a)&&paved(b)&&!lines(a)!==!lines(b))note('middle line, '+place+', '+by,p,say)
      if((a.surface||'asphalt')!==(b.surface||'asphalt'))note('surface, '+place+', '+by,p,say)
    })
  }
  if(sum.tiles%20000===0)console.error(sum.tiles,'tiles')
}
console.log(sum.tiles+' tiles, '+sum.roads+' pieces of road, '+Math.round(sum.km)+' km, '+sum.joints+' joints')
for(const [what,{count,at}] of Object.entries(found).sort())console.log(String(count).padStart(7),what,count?'\n'+at.filter((_,k)=>k%Math.ceil(at.length/top)===0).map(q=>'          '+q[0]+','+q[1]+' '+q[2]).join('\n'):'')
const out=opt('json',null);if(out)writeFileSync(out,JSON.stringify({sum,found}))
