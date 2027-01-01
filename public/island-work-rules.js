// B2031: one thing to do on each bigger island, as plain rules (tests/island.test.mjs). Every work is a row: who asks, where, and a
// list of points. mode: 'visit' goes to every point in any order and does something there (E); 'carry' brings n things from the pile
// to one place, one at a time; 'drive' takes who asks along in a free seat, point after point (B2276: really, run.aboard); 'cycle' goes round the points in order by
// bicycle before the time is up. island-work.js plays them. Progress and rest are this player's own.
import {isCar} from './crew-move-rules.js'
import {angla,tail,castle,inCastle} from './island-place.js'
export const reason='island',rest=600,reach=2.6,boarding=8,side=2.6 // seconds until the same work is there again; metres
const torch=(u,v)=>inCastle(u,v)
export const works=[
  {id:'linnus',island:'Saaremaa',who:'Linnusevaht Villu',title:'Linnuse tõrvikud',ask:'„Õhtul tuleb rahvas linnust vaatama. Süüta seitse tõrvikut ümber müüri, siis nad näevad, kuhu kukkuda."',
    mode:'visit',verb:'Süüta tõrvik',thing:'tõrvik',icon:'!',at:torch(.2,-24.4),points:[torch(-26,25),torch(-26,0),torch(-27,-28),torch(-8.4,-24),torch(29,-28),torch(27,0),torch(26,25)],pay:9,done:'„Nüüd on valge nagu päeval. Ainult päeval on odavam."'},
  {id:'angla',island:'Saaremaa',who:'Mölder Oskar',title:'Tuulikud tuulde',ask:'„Tuul pööras, veskid mitte. Võta igal veskil sabast kinni ja keera nina tuulde."',
    mode:'visit',verb:'Keera tuulik tuulde',thing:'tuulik',icon:'!',at:{x:-117379,z:101003},points:angla.map(tail),pay:9,done:'„Käivad! Jahu tuleb, leib tuleb, ainult müüja läks lõunale."'},
  {id:'koguva',island:'Muhu',who:'Perenaine Räästa Riina',title:'Kiviaia auk',ask:'„Lambad leidsid aiast augu. Too põllult viis kivi, enne kui naabri kapsad otsa saavad."',
    mode:'carry',verb:'Võta kivi',put:'Lao kivi aeda',thing:'kivi',icon:'!',at:{x:-94822,z:93574},from:{x:-94790,z:93548},to:{x:-94826,z:93566},n:5,pay:9,done:'„Peab vett. Vett ei pidanud, aga lambaid peab."'},
  {id:'kopu',island:'Hiiumaa',who:'Tulevaht Ants',title:'Kõpu tuli',ask:'„Vanasti põles siin torni otsas päris lõke. Too neli sületäit puid riidast torni juurde, teeme täna vana moodi."',
    mode:'carry',verb:'Võta sületäis puid',put:'Pane puud vinna',thing:'sületäis',icon:'!',at:{x:-145378,z:57063},from:{x:-145352,z:57082},to:{x:-145374,z:57057},n:4,pay:10,done:'„Põleb! Laevad näevad, naaber näeb ka. Naaber juba helistas."'},
  {id:'kihnu',island:'Kihnu',who:'Kihnu Manni',title:'Memme sõit',ask:'„Kirikusse on vaja jõuda ja siis tuletorni juurde, seal on sõbranna. Külgkorviga ratas on siin. Mina istun korvi, sina sõidad."',
    mode:'drive',go:'Vii Kihnu Manni: ',fetch:'Võta Kihnu Manni peale · peatu tema juures',thing:'peatus',icon:'!',at:{x:-40908,z:144556},points:[{x:-42645,z:145624,name:'Kihnu kirik',r:50},{x:-43342,z:149638,name:'Kihnu tuletorn',r:45},{x:-40902,z:144559,name:'sadam',r:25}],pay:18,done:'„Kolm ratast ja tuul juustes, nii peabki. Aitäh, laps!"'},
  {id:'vormsi',island:'Vormsi',who:'Postiljon Siiri',title:'Vormsi postiring',ask:'„Neli kirja, üks jalgratas ja kaksteist minutit. Mina jõudsin kümnega, aga mul oli taganttuul."',
    mode:'cycle',go:'Vii kiri rattaga: ',thing:'kiri',icon:'!',at:{x:-85018,z:50300},points:[{x:-85176,z:49828,name:'Hullo talu',r:10},{x:-85728,z:48894,name:'Vormsi kirik',r:40},{x:-84911,z:50514,name:'Hullo põhjaots',r:12},{x:-85012,z:50300,name:'postimaja',r:10}],time:720,pay:12,done:'„Kõik kohal ja ainult üks kiri märg. Uus rekord."'}
]
export const byId=Object.fromEntries(works.map(w=>[w.id,w]))
export const total=w=>w.mode==='carry'?w.n:w.points.length
export const begin=w=>({w,got:[],held:false,n:0,left:w.time||0,phase:'on',...w.mode==='drive'&&{aboard:false,at:w.at}})
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// What E would do at q now: {label, i} or null.
export function offer(run,q){
  const {w}=run;if(run.phase!=='on'||w.mode==='drive'||w.mode==='cycle')return null
  if(w.mode==='carry'){if(run.held)return d(q,w.to)<reach?{label:w.put,i:0}:null;return d(q,w.from)<reach?{label:w.verb,i:0}:null}
  const i=w.points.findIndex((o,k)=>!run.got[k]&&d(o,q)<reach);return i<0?null:{label:w.verb,i}
}
// E pressed there. Returns 'take', 'put', 'do' or ''.
export function act(run,q){
  const o=offer(run,q);if(!o)return ''
  if(run.w.mode==='carry'){run.held=!run.held;if(run.held)return 'take';run.n++}else{run.got[o.i]=true;run.n++}
  if(run.n>=total(run.w))run.phase='done'
  return run.w.mode==='carry'?'put':'do'
}
// A moment of driving or cycling. ride: what the player rides (game.js p.ride) or ''; seat: is one free beside them. Returns 'point', 'late',
// 'aboard' and 'off' (who rides along got in, or out where the player left the vehicle) or ''.
export const fits=(w,ride)=>w.mode==='drive'?isCar(ride)||ride==='Moto'||ride==='Sidecar':w.mode==='cycle'?(ride==='Bike'||ride==='Cargo'):!ride
export function step(run,dt,q,ride,speed=0,seat=1){
  const {w}=run;if(run.phase!=='on'||!['drive','cycle'].includes(w.mode))return ''
  if(w.time){run.left-=dt;if(run.left<=0){run.phase='late';return 'late'}}
  if(w.mode==='drive'){
    // She gets out on the vehicle's right, by the roadside.
    if(run.aboard&&!fits(w,ride)){const o=run.last||q,a=o.a||0;run.aboard=false;run.at={x:o.x+Math.cos(a)*side,z:o.z-Math.sin(a)*side};return 'off'}
    if(run.aboard)run.last={x:q.x,z:q.z,a:q.a}
    if(!run.aboard){if(!seat||!fits(w,ride)||Math.abs(speed)>2||d(run.at,q)>boarding)return '';run.aboard=true;return 'aboard'}
  }
  const o=w.points[run.n];if(!fits(w,ride)||d(o,q)>o.r||w.mode==='drive'&&Math.abs(speed)>2)return ''
  run.n++;if(run.n>=w.points.length)run.phase='done';return 'point'
}
// Where to next, and what to say of it.
export function target(run,q){
  const {w}=run
  if(w.mode==='drive'&&!run.aboard&&run.phase==='on')return run.at
  if(w.mode==='carry')return run.held?w.to:w.from
  if(w.mode!=='visit')return w.points[Math.min(run.n,w.points.length-1)]
  let best=null;w.points.forEach((o,k)=>{if(!run.got[k]&&(!best||d(o,q)<d(best,q)))best=o});return best||w.at
}
export function status(run){
  const {w}=run,n=run.n+'/'+total(w),clock=w.time?' · aega '+Math.floor(Math.max(0,run.left)/60)+':'+String(Math.floor(Math.max(0,run.left)%60)).padStart(2,'0'):''
  if(w.mode==='carry')return (run.held?w.put:w.verb)+' · viidud '+n+' · '+w.island
  if(w.mode==='visit')return w.verb+' · tehtud '+n+' · '+w.island
  if(w.mode==='drive'&&!run.aboard&&run.phase==='on')return w.fetch
  return w.go+w.points[Math.min(run.n,w.points.length-1)].name+clock
}
// B2276: the ground kept free from who asks to the nearest road ({line, width}) within 40 m, so that no garden's fence shuts them in (on
// Vormsi one stood between the road and the postwoman with her bicycle): [[x, z, r], …].
export function wayIn(at,ways,most=40){
  let best=most,to=null
  for(const w of ways)if(w.width>=3.5)for(let i=1;i<w.line.length;i++){
    const [x,z]=w.line[i-1],dx=w.line[i][0]-x,dz=w.line[i][1]-z,f=Math.max(0,Math.min(1,((at.x-x)*dx+(at.z-z)*dz)/(dx*dx+dz*dz||1))),q=[x+dx*f,z+dz*f],m=Math.hypot(q[0]-at.x,q[1]-at.z)
    if(m<best){best=m;to=q}
  }
  if(!to)return []
  const n=Math.ceil(best/1.5),out=[];for(let i=0;i<=n;i++)out.push([at.x+(to[0]-at.x)*i/n,at.z+(to[1]-at.z)*i/n,1.8]);return out
}
