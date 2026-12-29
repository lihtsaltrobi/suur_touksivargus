// B1813: the railway platforms of every tile (public/platform-rules.js) and the even stretch of ground and track beside
// them. Worked out from the elevation model and the measured track beds once, when a tile near one is first asked for.
import {stops,second} from '../public/rail-stops.js'
import {prepare,surface,beds as laid} from '../public/grades.js'
import {doors,world as houseWorld} from '../public/tartu-jaam-rules.js'
import {gridHeight} from './rail-defaults.mjs'
import {reach,plan,fit,yard,planeIn,baltiDecks,platforms,toWorld,toLocal,jaam,RAMP,DEEP} from '../public/platform-rules.js'

// B1612's waiting room opens .9 m behind the platform.
const tartuDoor=s=>{const d=doors.find(d=>d.id==='platform'),[u,v]=toLocal(s,...houseWorld(d.u,d.v));return {u,v,w:d.w+.4}}
const PAIR=165
const size=300,key=(x,z)=>Math.round(x/size)+','+Math.round(z/size)
export const stations=[...stops.slice(1),...second]
const near=([x,z],[u,v],[p,q])=>{const dx=p-u,dz=q-v,f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-u-f*dx,z-v-f*dz)}
const inside=(line,x,z)=>{let c=false;for(let i=0,j=line.length-1;i<line.length;j=i++){const [a,b]=line[i],[p,q]=line[j];if(b>z!==q>z&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}

// grid(i,j): a tile's elevation or null. rails(i,j), ways(i,j), blocks(i,j): what is mapped there. graded(i,j): its grade
// lines. mapped(name): the mapped platform length and station house of a stop.
export function platformTiles({grid,rails,ways,blocks,graded,mapped}){
  const tiles=new Map(),done=new Map()
  const reaches=(id,frame,u0,u1,v0,v1)=>{
    for(let u=u0-30;u<=u1+30;u+=10)for(let v=v0-8;v<=v1+8;v+=8){const k=key(...toWorld(frame,u,v));if(!tiles.has(k))tiles.set(k,new Set());tiles.get(k).add(id)}
  }
  for(const s of stations)reaches(s.name,s,-60-RAMP,60+RAMP,-6,6)
  reaches('Balti',jaam,-120,56,-78,-18)
  // The track bed as the game has it without the platform: a measured or default one, else the elevation model.
  async function beds(points){
    const known=new Map(),out=[]
    for(const [u,x,z] of points){
      const k=key(x,z),[i,j]=k.split(',').map(Number)
      if(!known.has(k)){const g=await grid(i,j);if(!g)throw Error('no ground');known.set(k,{g,lines:prepare(await graded(i,j),0)})}
      const {g,lines}=known.get(k),base=laid(lines,x,z,gridHeight(g,i*size,j*size,x,z)) // B2261
      out.push([u,surface(lines,'rail',x,z,base)??base])
    }
    return out
  }
  const flat=async points=>points.map(([u])=>[u,0]) // no elevation: a level one, for the client that has none either
  // B2160: the two platforms of a halt lie on one plane when they stand across the tracks from each other, or nearly end to
  // end: each evens the ground and the tracks round it, the other's too.
  // B2161: so do those of a station, unless they are apart.
  const pair=s=>s.label&&!s.apart?stations.filter(q=>!q.apart&&q.label===s.label&&Math.hypot(q.x-s.x,q.z-s.z)<PAIR):[s]
  async function station(s,beds){
    const I=Math.round(s.x/size),J=Math.round(s.z/size),info=mapped(s.name),L=reach(rails(I,J),s,s.long||info?.platform||16),end=L/2+RAMP,both=pair(s),first=both[0]
    const list=[];for(const q of both){const e=q===s?end:(q.long||mapped(q.name)?.platform||16)/2+RAMP;for(let u=-e;u<=e;u+=2){const at=toWorld(q,u,-3.6);list.push([q===first?u:toLocal(first,...at)[0],...at])}}
    const fitted=fit(await beds(list)),line=s===first?fitted:planeIn(first,fitted,s),around=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)around.push([I+i,J+j])
    const close=l=>l.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<200),tracks=around.flatMap(q=>rails(...q)),streets=(await Promise.all(around.map(q=>ways(...q)))).flat().filter(w=>w.width>=3&&!w.bridge&&close(w.line))
    // The houses the platform does not make way for (city.js dropped(): those within 9 m of the stop go), and the station's own.
    const houses=[...(await Promise.all(around.map(q=>blocks(...q)))).flat().filter(b=>close(b.line)&&!inside(b.line,s.x,s.z)&&!b.line.some((p,k)=>k&&near([s.x,s.z],b.line[k-1],p)<9)).map(b=>b.line),...info?.house?[info.house.line]:[]]
    const free=(x,z)=>!tracks.some(l=>l.some((p,k)=>k&&near([x,z],l[k-1],p)<1.75))&&!streets.some(w=>w.line.some((p,k)=>k&&near([x,z],w.line[k-1],p)<w.width/2+.4))&&
      !houses.some(l=>inside(l,x,z)||l.some((p,k)=>k&&near([x,z],l[k-1],p)<.6))
    return {decks:[plan(s,L,tracks,line,free,s.name==='Tartu'?[tartuDoor(s)]:[])],yards:[yard(s.name,s,line,-end-1,end+1,-5.6,s.deep?s.deep+3.6:DEEP+1.6)]}
  }
  async function balti(beds){
    const list=[];for(let u=-110;u<=46;u+=4)for(const [,,v0,v1] of platforms.slice(0,5))list.push([u,...toWorld(jaam,u,(v0+v1)/2-5)])
    const line=fit(await beds(list))
    return {decks:baltiDecks(line),yards:[yard('Balti',jaam,line,-118,72,-78,-18.6)]}
  }
  const made=(id,heights)=>id==='Balti'?balti(heights):station(stations.find(s=>s.name===id),heights)
  const resolve=id=>{
    if(!done.has(id))done.set(id,made(id,beds).catch(()=>{done.delete(id);return made(id,flat).then(q=>({...q,yards:[]}))}))
    return done.get(id)
  }
  return async(i,j)=>{
    const list=await Promise.all([...tiles.get(i+','+j)||[]].map(resolve))
    return {decks:list.flatMap(q=>q.decks),yards:list.flatMap(q=>q.yards)}
  }
}
