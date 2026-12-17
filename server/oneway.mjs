// B950: one-way streets and lane counts from OSM (tools/pack-oneway.mjs), laid onto the game's streets.
// A one-way street's line is turned to run the way traffic drives. lanes counts the whole carriageway.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

// The direction (1 along the line, -1 against it, 0 both ways) and lane count in a way's OSM tags.
export function traffic(tags={}){
  const o=tags.oneway,round=/^(roundabout|circular)$/.test(tags.junction||'')
  const oneway=o==='-1'||o==='reverse'?-1:/^(yes|true|1)$/.test(o||'')||o===undefined&&(round||tags.highway==='motorway')?1:0
  return {oneway,lanes:Math.min(8,parseInt(tags.lanes)||0)}
}
// B1418: the turn arrows of each lane, left to right as OSM lists them, one letter per turn: L left, l slight
// left, T through, r slight right, R right, U back. Merges count as through; none or nothing is ''.
const TURN={left:'L',sharp_left:'L',slight_left:'l',through:'T',throught:'T',merge_to_left:'T',merge_to_right:'T',slight_right:'r',right:'R',sharp_right:'R',reverse:'U'}
export const turnLanes=v=>v?v.split('|').map(l=>[...new Set(l.split(';').map(t=>TURN[t.trim()]||''))].join('')).join('|'):''
const count=v=>Math.min(8,parseInt(v)||0)
// Whether a direction has a bus lane: lanes:bus, a designated lane in bus:lanes, or a busway.
const busIn=(tags,dir)=>{
  const s=dir?':'+dir:''
  return count(tags['lanes:bus'+s])>0||/designated/.test(tags['bus:lanes'+s]||'')||tags['busway'+(dir==='backward'?':left':':right')]==='lane'||tags['busway:both']==='lane'
}
export const KINDS=['no_left_turn','no_right_turn','no_straight_on','no_u_turn','no_entry','only_left_turn','only_right_turn','only_straight_on','only_u_turn']
// B1418: what else the tags say about the lanes, along the way's line (a one-way street's as it drives):
// [link, turn lanes forward, backward, lanes forward, backward, bus lane bits (1 forward, 2 backward)], or null.
export function lanes(tags={},oneway=traffic(tags).oneway){
  const link=/_link$/.test(tags.highway||'')?1:0
  let f,b,bus
  if(oneway){f=turnLanes(tags['turn:lanes']||tags['turn:lanes:forward']);b='';bus=busIn(tags)||busIn(tags,'forward')||tags.busway==='lane'?1:0}
  else{
    f=turnLanes(tags['turn:lanes:forward']);b=turnLanes(tags['turn:lanes:backward'])
    const both=count(tags['lanes:bus'])>1||tags.busway==='lane'
    bus=(busIn(tags,'forward')||both?1:0)|(busIn(tags,'backward')||both?2:0)
  }
  const row=[link,f,b,count(tags['lanes:forward']),count(tags['lanes:backward']),bus]
  return link||f||b||row[3]||row[4]||bus?row:null
}
const file=new URL('./oneway.json.gz',import.meta.url)
const bundle=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{source:'',roads:[],tiles:{}}
export const source=bundle.source
const lines=bundle.roads.map(([oneway,lanes,...flat],i)=>{
  const line=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=2)line.push([(x+=flat[i])/10,(z+=flat[i+1])/10])
  return {oneway,lanes,line,more:bundle.more?.[i]}
})
const at=key=>(bundle.tiles[key]||[]).map(i=>lines[i])
// B1418: the turn restrictions near a tile, as [kind, via x, via z, heading in, heading out] (pack-oneway.mjs),
// with the 3×3 tiles around so a junction on the seam binds the cars of both tiles.
// far: metres past the streets just outside the tile (B1441).
export function bansAt(i,j,list=bundle.bans||{},far=0){
  const out=[],n=1+Math.ceil(far/300)
  for(let u=i-n;u<=i+n;u++)for(let v=j-n;v<=j+n;v++)for(const b of list[u+','+v]||[])
    if(Math.abs(b[1]/10-i*300)<215+far&&Math.abs(b[2]/10-j*300)<215+far&&!out.some(o=>o+''===b+''))out.push([b[0],b[1]/10,b[2]/10,b[3],b[4]])
  return out
}

// How the road data runs beside a short piece of street: the sum of its length with (+) or against (-) the
// line, and the lanes. Both come from OSM, so the same street lies within a metre.
function match(piece,roads){
  const [x,z,dx,dz]=piece
  let best=1.3,found
  for(const road of roads)for(let k=1;k<road.line.length;k++){
    const [a,b]=road.line[k-1],ux=road.line[k][0]-a,uz=road.line[k][1]-b,len=Math.hypot(ux,uz)
    if(!len)continue
    const cos=(ux*dx+uz*dz)/len,t=((x-a)*ux+(z-b)*uz)/len/len
    if(Math.abs(cos)<.97||t<-.02||t>1.02)continue
    const d=Math.abs((x-a)*uz-(z-b)*ux)/len
    if(d<best){best=d;found={dir:road.oneway?Math.sign(cos):0,lanes:road.lanes,road,along:Math.sign(cos)}}
  }
  return found
}
export function direct(ways,roadsAt=at){
  for(const way of ways){
    if(way.width<5||way.line.length<2)continue
    let one=0,total=0;const lanes={},tagged=new Map()
    for(let k=1;k<way.line.length;k++){
      const [a,b]=way.line[k-1],[c,d]=way.line[k],len=Math.hypot(c-a,d-b)
      if(len<.3)continue
      const x=(a+c)/2,z=(b+d)/2,hit=match([x,z,(c-a)/len,(d-b)/len],roadsAt(Math.round(x/300)+','+Math.round(z/300)))
      total+=len
      if(!hit)continue
      one+=hit.dir*len;if(hit.lanes)lanes[hit.lanes]=(lanes[hit.lanes]||0)+len
      if(hit.road.more)tagged.set(hit.road,(tagged.get(hit.road)||0)+len*hit.along)
    }
    let flip=false
    if(Math.abs(one)>total*.6){way.oneway=true;if(one<0){way.line.reverse();flip=true}}
    const n=Object.entries(lanes).sort((p,q)=>q[1]-p[1])[0]
    if(n&&n[1]>total*.4)way.lanes=+n[0]
    // B1418: the lane tags of the road that runs along most of it, turned to the way's own direction.
    const [road,run]=[...tagged].sort((p,q)=>Math.abs(q[1])-Math.abs(p[1]))[0]||[]
    if(road&&Math.abs(run)>total*.5){
      const [link,f,b,lf,lb,bus]=road.more,back=run<0!==flip
      if(link)way.link=true
      const turns=back?[b,f]:[f,b];if(turns[0]||turns[1])way.turns=turns
      if(lf||lb)way.split=back?[lb,lf]:[lf,lb]
      if(bus)way.bus=back?(bus&1)<<1|bus>>1:bus
    }
  }
  return ways
}
// B1418: where a bus or trolleybus route runs along a bus lane: [from, to, metres right of the line] along it,
// the offset of the road's rightmost lane, for the client to steer into (public/transit.js laneSide()).
const busRoads=new Map()
for(const road of lines)if(road.more?.[5])for(let k=1;k<road.line.length;k++){
  const [a,b]=road.line[k-1],[c,d]=road.line[k],key=Math.round((a+c)/200)+','+Math.round((b+d)/200)
  if(!busRoads.has(key))busRoads.set(key,[]);busRoads.get(key).push([road,a,b,c,d])
}
export function busRuns(line,roads=busRoads){
  const runs=[];let s=0,open=null
  const sideAt=(x,z,dx,dz)=>{
    for(let i=Math.round(x/100)-1;i<=Math.round(x/100)+1;i++)for(let j=Math.round(z/100)-1;j<=Math.round(z/100)+1;j++)
      for(const [road,a,b,c,d] of roads.get(i+','+j)||[]){
        const ux=c-a,uz=d-b,len=Math.hypot(ux,uz),cos=(ux*dx+uz*dz)/len,t=((x-a)*ux+(z-b)*uz)/len/len
        if(Math.abs(cos)<.95||t<0||t>1||Math.abs((x-a)*uz-(z-b)*ux)/len>2.5)continue
        if(!(road.more[5]&(cos>0?1:2)))continue
        const n=road.oneway?road.lanes:road.more[cos>0?3:4]||road.lanes/2
        if(n>=2)return Math.min(6,Math.round(((road.oneway?(n-1)/2:n-.5)*3.2)*10)/10)
      }
    return 0
  }
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],len=Math.hypot(c-a,d-b)
    for(let f=2;f<len;f+=4){
      const side=len?sideAt(a+(c-a)*f/len,b+(d-b)*f/len,(c-a)/len,(d-b)/len):0,at=s+f
      if(open&&(side!==open[2]||at-open[1]>8)){if(open[1]-open[0]>=20)runs.push(open);open=null}
      if(side){if(open)open[1]=at;else open=[at,at,side]}
    }
    s+=len
  }
  if(open&&open[1]-open[0]>=20)runs.push(open)
  return runs.map(([a,b,side])=>[Math.round(a),Math.round(b),side])
}
