// B1798: Vilks, the short-video app of the game's phone: the rules that the server, the page and the tests share. The clips
// of the house are scripts (vilks-clips.js); a player's clip is a tape: the numbers of the last seconds of what they did
// (vilks-tape.js), never a picture. Drawing: vilks-art.js; the app: vilks.js; what is kept: server/vilks.mjs.
import {clips,clipBy} from './vilks-clips.js'
import {names as poseNames} from './vilks-poses.js'

export const R={
  rate:8,secs:7,after:2.5,            // samples a second, how long a clip is and how much of that comes after the deed
  least:20,most:56,                   // samples in a clip
  caption:60,bytes:15000,             // characters of a caption; the whole message (a socket takes 16 kB)
  keep:60,each:4,                     // clips kept in all and of one player: the oldest goes
  gap:45000,day:10,                   // between two posts, and posts a day
  says:3,talk:40,                     // ready comments of one player under one clip, and how many a clip keeps
  sendGap:4000,again:30000,           // between two shares, and the same clip to the same player
  points:{like:10,view:1},perEuro:5,  // others' likes and views bring points, five of them a euro
  money:20,                           // euros a day at most
  likesPerFame:3,fame:3               // so many likes a point of reputation, so many of those a day
}
// The ready comments: nothing is ever written by hand, so there is nothing to moderate.
export const says=['Naabrimees nuttis naerust','Sama asi juhtus mu onuga','Kes seda filmis?','Vaatasin 14 korda','Tõuks oli süütu','Politsei, palun reageerige','Mul on küsimusi','Ema, ma olen Vilksis!',
  '10/10, sööksin uuesti','Kus on teine osa?','Kass kiidab heaks','See on kunst','Ära tee seda kodus','Tee seda minu kodus','Saatsin vanaemale','Vanaema saatis tagasi','Füüsikaõpetaja lahkus vestlusest',
  'Kindlustus ei kata','Kajakas maksis selle kinni','Nii me siin elamegi','Täpselt nagu esmaspäev','Kohuke oleks aidanud','Ma ei maganud pärast seda','Eesti Vabariik 1918–alati']
export const kinds={
  trick:{name:'Trikk',caps:['Nii seda tehaksegi','Üks katse, null hirmu','Maandumine oli plaanis'],before:'Vaata nüüd…',at:'JAA!',after:'Kõik kondid alles.'},
  crash:{name:'Avarii',caps:['Pidurid on soovituslikud','See ei olnud minu süü','Post tuli ise ette'],before:'Kõik on kontrolli all…',at:'AI!',after:'Ei olnud.'},
  chase:{name:'Tagaajamine',caps:['Läksid valele poole','Ma olin kogu aeg siin','Head aega, härra vanem'],before:'Nad on mul kannul…',at:'Ja läinud!',after:'Keda te otsite?'},
  rob:{name:'Rööv',caps:['Laenasin natuke','Taskud olid liiga rasked','Annan homme tagasi'],before:'Tere, kas raha on?',at:'Aitäh!',after:'Viisakus ennekõike.'}
}
export const capText=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,' ').replace(/https?:\S*|www\.\S*|\S+\.(?:ee|com|net|org|io|ru)\b\S*/gi,'').replace(/[<>@]/g,'').replace(/\s+/g,' ').trim()].slice(0,R.caption).join('').trim():''
export const count=n=>n<1000?String(n):n<10000?(Math.floor(n/100)/10).toLocaleString('et')+' t':Math.floor(n/1000)+' t'

// ---- Whose clip: 's:<id>' one of the house, 'p:<number>' a player's.
export const own=id=>'s:'+id,theirs=n=>'p:'+n
export function keyOf(s){
  if(typeof s!=='string'||s.length>40)return null
  if(s.startsWith('s:')&&clipBy(s.slice(2)))return {own:true,id:s.slice(2)}
  const m=/^p:([1-9]\d{0,11})$/.exec(s)
  return m?{own:false,id:+m[1]}:null
}
export const validSay=c=>Number.isInteger(c)&&c>=0&&c<says.length

// ---- A tape. One sample is a row of whole numbers: where the ride or the walker is (cm from the first sample; hundredths of
// a radian), the ground there, the figure on it and its pose (vilks-poses.js), and whether it is riding.
export const cols=['x','y','z','a','rx','rz','bank','g','px','py','pz','prx','pry','prz',...poseNames,'on']
export const wide=cols.length,col=Object.fromEntries(cols.map((n,i)=>[n,i]))
const cm=new Set(['x','y','z','g','px','py','pz','dy']),far={x:90000,z:90000,y:20000,g:20000}
export const scale=cols.map(n=>n==='on'?1:100)
export const bound=cols.map(n=>n==='on'?1:far[n]??(cm.has(n)?400:640))
export const step=1500 // cm between two samples: 120 m/s, over anything one drives
// What is wrong with a tape {n, hit, f}, or ''. hit: the sample of the deed itself.
export function badTape(o){
  if(!o||typeof o!=='object')return 'no tape'
  const {n,hit,f}=o
  if(!Number.isInteger(n)||n<R.least||n>R.most)return 'length'
  if(!Number.isInteger(hit)||hit<1||hit>=n)return 'hit'
  if(!Array.isArray(f)||f.length!==n*wide)return 'size'
  for(let i=0;i<f.length;i++){const v=f[i];if(!Number.isInteger(v)||v>bound[i%wide]||v<-bound[i%wide])return 'number '+cols[i%wide]}
  for(let k=0;k<n;k++){
    const o=k*wide
    if(f[o+col.on]<0)return 'number on'
    if(!k){if(f[o+col.x]||f[o+col.z])return 'start';continue}
    if(Math.hypot(f[o]-f[o-wide],f[o+1]-f[o+1-wide],f[o+2]-f[o+2-wide])>step)return 'leap'
  }
  return ''
}
const turned=new Set(['a','rx','rz','prx','pry','prz'].map(n=>col[n])),whole=6.283185307179586
// The tape at t seconds into out (metres, radians); between two samples it glides, angles the short way.
export function sample(o,t,out){
  const at=Math.max(0,Math.min(o.n-1.001,t*R.rate)),k=Math.floor(at),u=at-k,p=k*wide,q=p+wide
  for(let i=0;i<wide;i++){
    const a=o.f[p+i]/scale[i];let d=o.f[q+i]/scale[i]-a
    if(turned.has(i))d-=whole*Math.round(d/whole)
    out[i]=i===col.on?a:a+d*u
  }
  return out
}
export const length=o=>(o.n-1)/R.rate

// ---- A script worked out into tracks: where each of the cast is at any moment, so a clip can be begun anywhere.
const moves=['x','y','z','turn','tilt','roll','size']
export function value(track,t){
  let v=track[0].to
  for(let i=1;i<track.length;i++){
    const s=track[i];if(t<s.t)break
    if(t>=s.t+s.over){v=s.to;continue}
    const u=(t-s.t)/s.over;v=s.from+(s.to-s.from)*(s.over>.8?u:u*u*(3-2*u))
  }
  return v
}
export const state=(list,t)=>{let v=list[0];for(const s of list)if(s.t<=t)v=s;return v}
export function script(c){
  const cast={}
  for(const [name,o] of Object.entries(c.cast)){
    const [x=0,z=0,turn=0,y=0]=o.at||[],start={x,z,turn,y,tilt:0,roll:0,size:o.size??1},tracks={}
    for(const m of moves)tracks[m]=[{t:0,over:0,from:start[m],to:start[m]}]
    cast[name]={o,tracks,poses:[{t:0,pose:o.who?'stand':''}],shows:[{t:0,show:o.show!==false}]}
  }
  const said=[],cams=[]
  for(const b of c.beats)for(const [k,v] of Object.entries(b)){
    if(k==='t'||k==='over')continue
    if(k==='say'){said.push({t:b.t,text:v});continue}
    if(k==='cam'){cams.push({t:b.t,to:v,over:cams.length?b.over||0:0});continue}
    const a=cast[k];if(!a)throw Error(c.id+': '+k+' is not in the cast')
    for(const [m,to] of Object.entries(v)){
      if(m==='over')continue
      if(m==='pose')a.poses.push({t:b.t,pose:to})
      else if(m==='show')a.shows.push({t:b.t,show:to})
      else if(moves.includes(m))a.tracks[m].push({t:b.t,over:v.over??.25,from:value(a.tracks[m],b.t),to})
      else throw Error(c.id+': '+k+' cannot '+m)
    }
  }
  if(!said.length||said[0].t)said.unshift({t:0,text:''})
  return {id:c.id,secs:c.secs,set:c.set,cast,said,cams}
}
export function camera(cams,t,out){
  let i=0;while(i+1<cams.length&&cams[i+1].t<=t)i++
  const c=cams[i],from=cams[Math.max(0,i-1)].to,u=c.over?Math.min(1,(t-c.t)/c.over):1,k=u*u*(3-2*u)
  for(let j=0;j<6;j++)out[j]=from[j]+(c.to[j]-from[j])*k
  return out
}

// ---- The feed: the house's clips in an order of its own for every visit, those not seen yet first, and among them a
// player's at every second place while there are any, the newest first.
export function feed(players,seen=new Set(),rand=Math.random){
  const mixed=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  const ids=clips.map(c=>own(c.id)),house=[...mixed(ids.filter(k=>!seen.has(k))),...mixed(ids.filter(k=>seen.has(k)))]
  const folk=[...players.filter(k=>!seen.has(k)),...players.filter(k=>seen.has(k))],out=[]
  while(house.length||folk.length){if(house.length)out.push(house.shift());if(folk.length)out.push(folk.shift())}
  return out
}
