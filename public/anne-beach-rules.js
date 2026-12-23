// B1785: the beach of the Anne canal in Tartu, where Uudo swims the crocodile Muki and Miralda the boa Sall, and the
// lifeguard Peep tells them off every four minutes. A nod to a piece of news from 2012; everybody here is made up.
// Pure rules, no Three.js: where the beach is, who does what when (the shared clock, so every player sees the same
// round), the ways of the animals, what is said and what a pat brings. anne-beach.js draws and plays it, anne-beach-art.js
// has the shapes. In winter (season.js) the canal is ice: Muki sits in a hot tub in a bobble hat, Sall bathes in a hole in the
// ice at one end of a scarf that Miralda is still knitting.

// ---- Where. World metres (+z south). u runs along the shore to the south-east, v inland from the water's edge (under 0
// in the water), measured on the game's own shore line (B1743) on the north-east bank, where the aerial photo has the sand.
export const origin={x:118700,z:115141.2}
const U=[.643,.766],V=[.766,-.643]
export const world=(u,v)=>({x:origin.x+u*U[0]+v*V[0],z:origin.z+u*U[1]+v*V[1]})
export const local=(x,z)=>{const dx=x-origin.x,dz=z-origin.z;return {u:dx*U[0]+dz*U[1],v:dx*V[0]+dz*V[1]}}
export const turn=Math.atan2(-U[1],U[0]) // rotation.y of a group whose x is u and whose z is -v
export const near={build:130,drop:160,live:75,talk:32}
export const owns=t=>Math.round(origin.x/300)*300===t.x&&Math.round(origin.z/300)*300===t.z
// The canal as a whole, and neither the Emajõgi beside it nor the Väike-Anne canal behind the bridge: it is what freezes
// over (streets.js iced).
export function onCanal(x,z){
  const a=x-118454,b=z-115038
  return b>-13&&a<606&&b*.533<a&&a+b<1148
}
// The sand: from under the water's edge up the bank, its edges a little wavy. [u, v of the inland edge]
export const sand={u0:-30,u1:27,low:-1.6,edge:u=>7.6+1.1*Math.sin(u*.31)+.6*Math.sin(u*.83+1)-7*Math.max(0,(Math.abs(u+1.5)-19)/11)**2}
export const clear=[[-18,3,8],[-6,5,10],[6,5,10],[18,3,8]].map(([u,v,r])=>({...world(u,v),r}))

// ---- When. One round of `cycle` seconds of the shared clock, from the moment the animals are back in the water.
export const cycle=240
export const phases=[['bath',150],['come',13],['row',33],['out',12],['dry',20],['back',12]]
const starts={};{let t=0;for(const [k,d] of phases){starts[k]=t;t+=d}}
export {starts}
const mod=(a,n)=>((a%n)+n)%n
// {k: the phase, s: seconds into it, f: 0-1 of it, at: seconds into the round, round: its number}
export function stage(t){
  const at=mod(t,cycle);let left=at
  for(const [k,d] of phases){if(left<d)return {k,s:left,f:left/d,at,round:Math.floor(t/cycle)};left-=d}
  return {k:'bath',s:0,f:0,at:0,round:Math.floor(t/cycle)}
}
const ease=k=>k*k*(3-2*k)
// 0 in the water, 1 out on the shore.
export function ashore(t){const q=stage(t);return q.k==='out'?ease(q.f):q.k==='dry'?1:q.k==='back'?1-ease(q.f):0}

// ---- The ways of the animals: a figure of eight of an ellipse in the water and one on the shore that touch where the
// animal comes out. Swum evenly by length, so that a snake's body can lie on the way behind its head.
// way: {u, v: where they touch, a, b: the half axes in the water, A, B: on the shore, laps a round, dir: 1 or -1 along u}
function ring(a,b,sign,n=96){
  const at=[0],p=[[0,0]]
  for(let k=1;k<=n;k++){const w=2*Math.PI*k/n,q=[a*Math.sin(w),sign*(b*Math.cos(w)-b)];p.push(q);at.push(at[k-1]+Math.hypot(q[0]-p[k-1][0],q[1]-p[k-1][1]))}
  return {long:at[n],point(s){
    s=mod(s,at[n]);let i=1,j=n;while(i<j){const m=(i+j)>>1;if(at[m]<s)i=m+1;else j=m}
    const f=(s-at[i-1])/(at[i]-at[i-1]);return [p[i-1][0]+(p[i][0]-p[i-1][0])*f,p[i-1][1]+(p[i][1]-p[i-1][1])*f]
  }}
}
export function route(way){
  const wet=ring(way.a,way.b,1),dry=ring(way.A,way.B,-1),half=dry.long/2,swim=wet.long*way.laps,all=dry.long+swim
  const [bath,out]=[starts.bath,starts.out]
  return {...way,wet:wet.long,dry:dry.long,all,
    // How far along the round's way the head is: 0 at rest on the shore, then down to the water, the laps, and up again.
    along(t){
      const q=stage(t)
      if(q.k==='dry')return all
      if(q.k==='back')return half*q.f*q.f*(2-q.f)
      if(q.k==='out')return half+swim+half*(1-(1-q.f)**2*(1+q.f))
      return half+swim*(q.at-bath)/(out-bath)
    },
    at(s){
      s=mod(s,all)
      const [x,y]=s<half?dry.point(half+s):s<half+swim?wet.point(s-half):dry.point(s-half-swim)
      return {u:way.u+way.dir*x,v:way.v+y}
    }}
}
// The hole in the ice and the hot tub.
export const hole={u:4,v:-4.6,r:1.55}
export const tub={u:-5,v:4.4,r:.86,h:.98,water:.84}
export const ways={
  open:{croc:route({u:-4.6,v:-2.5,a:2.5,b:1.3,A:2,B:1.75,laps:8,dir:-1}),boa:route({u:4.6,v:-2.5,a:2.8,b:1.35,A:1.9,B:1.75,laps:7,dir:1})},
  ice:{boa:route({u:hole.u,v:hole.v+1,a:1,b:1,A:1.6,B:1.65,laps:12,dir:1})}
}
// Muki by the clock: {u, v, look: [du,dv] ahead of the nose, up: metres over the ground, pitch, still: 0 swimming or
// walking, 1 at rest, tub: whether it sits in the tub}.
export const kennel={u:-2.5,v:4.9}
export function crocAt(t,ice){
  if(!ice){
    const r=ways.open.croc,s=r.along(t),q=r.at(s),n=r.at(s+.12),b=r.at(s-.12),k=stage(t).k
    return {...q,look:[n.u-b.u,n.v-b.v],up:0,pitch:0,still:k==='dry'?1:0,tub:false}
  }
  // In the tub: the tail down in the warm water, the chin on the edge. Out over the edge and down beside it.
  const k=ashore(t),sat=1-Math.min(1,k*2.2),arc=Math.sin(Math.PI*Math.min(1,k*1.25))
  const u0=tub.u+.12,v0=tub.v+.02
  return {u:u0+(kennel.u-u0)*k,v:v0+(kennel.v-v0)*k,look:[1,.35-.25*k+.16*Math.sin(t*.35)*sat],up:.72*(1-k)**.7+.42*arc,pitch:.5*sat-.5*Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(k-.45)*2.2)))),still:k===0||k===1?1:0,tub:k<.3}
}
// Sall: how far along its way the nose is; the body lies on ways.*.boa.at(s - metres behind the nose).
export const boaWay=ice=>(ice?ways.ice:ways.open).boa

// ---- Who. Feet at u, v; `see` what they look at. The profiles are figures' (appearance.js); made up from nobody.
export const name={croc:'Muki',boa:'Sall',uudo:'Uudo',miralda:'Miralda',peep:'vetelpäästja Peep'}
const bare=[0xffad73,0x9c5e40,0xffc28d,0xc58254] // person-art.js skins: a top in the skin's colour is none at all
export const cast=ice=>[
  {id:'uudo',name:name.uudo,look:1,...(ice?{u:-6.95,v:3.7,see:[-4.6,4.6],profile:{model:0,skin:2,hair:0,hairColor:6,gear:1,coat:0x3f7a4a,fit:[6,8,0,1,2,2],bag:3,jewel:0,mass:10}}
    :{u:-8.3,v:-1.1,see:[-4.6,-3.4],profile:{model:0,skin:2,hair:0,hairColor:6,gear:6,coat:0x3f7a4a,fit:[4,11,2,8,4,10],bag:3,jewel:0,mass:10}})},
  {id:'miralda',name:name.miralda,look:2,...(ice?{u:7.6,v:-2.9,see:[4.6,-4],sit:true,profile:{model:1,skin:0,hair:3,hairColor:5,gear:5,coat:0x8955e1,fit:[9,3,1,2,2,10],bag:3,jewel:1}}
    :{u:8.6,v:-1.1,see:[4.6,-3.4],profile:{model:1,skin:0,hair:3,hairColor:5,gear:2,coat:0x8955e1,fit:[2,9,2,3,4,7],bag:3,jewel:3}})},
]
// The lifeguard: red shorts and a white vest, in winter a warm red jacket; the whistle on a string.
export const guard=ice=>({id:'peep',name:name.peep,look:0,post:ice?{u:-.4,v:9.2}:{u:1.5,v:7.6},spot:ice?{u:-7.4,v:6}:{u:-7.4,v:1.3},
  profile:ice?{model:0,skin:0,hair:0,hairColor:4,gear:1,coat:0xd13637,fit:[6,6,1,2,2,2],bag:3,jewel:0}:{model:0,skin:0,hair:0,hairColor:4,gear:3,coat:0xd13637,fit:[3,4,2,6,4,2],bag:3,jewel:0,shape:2}})
// Where the lifeguard is at a time: {u, v, walk, to: [u,v] looked at}.
export function guardAt(t,ice){
  const g=guard(ice),q=stage(t),go=q.k==='come'?ease(Math.min(1,q.s/11)):q.k==='row'||q.k==='out'?1:q.k==='dry'?1-ease(Math.min(1,Math.max(0,q.s-5)/12)):0
  const walk=go>0&&go<1,home=q.k==='dry'
  const near=ice?[tub.u,tub.v]:[-5,-2.6]
  return {u:g.post.u+(g.spot.u-g.post.u)*go,v:g.post.v+(g.spot.v-g.post.v)*go,walk,to:walk?(home?[g.post.u,g.post.v]:[g.spot.u,g.spot.v]):go?near:[0,-8]}
}
// The bathers who wait their turn, well away, and stare: a queue along the shore, in winter in towels and hats on the ice.
export const queue=ice=>Array.from({length:5},(_,i)=>{
  const girl=i%2,skin=[0,2,3,0,1][i],swim=[6,9,3,11,8][i]
  return {id:'q'+i,name:'Ootaja',look:i%4,see:ice?[hole.u,hole.v]:[4,-3],...(ice?{u:12.2+i*1.05,v:-5.4+.25*Math.sin(i*2.1)}:{u:15.2+i*1.1,v:1.7+.35*Math.sin(i*2.1)}),
    profile:ice?{model:girl,skin,hair:[0,4,0,1,5][i],hairColor:[0,4,2,3,1][i],gear:1,kit:4,bag:3,jewel:0}
      :{model:girl,skin,hair:[0,2,0,7,5][i],hairColor:[0,4,2,3,1][i],gear:[0,6,2,0,3][i],coat:girl?0xe58fb0:bare[skin],fit:[girl?2:3,girl?swim:0,2,swim,4,7],bag:3,jewel:0}}
})

// ---- What is said, by the clock: {who, text} or null.
export const rows={
  open:[
    [['peep','Krokodill veest välja! Kohe!'],['uudo','Ta on rihma otsas!'],['peep','See on inimeste rand!'],['miralda','Sall ei hammusta, ta kallistab.'],['peep','Boa ka! Kord on kord.'],['uudo','Hea küll. Muki, tule kuivama!']],
    [['peep','Jälle teie! Loomad välja!'],['uudo','Ta on rihma otsas! Näe, siin!'],['peep','Lapsed ei julge vette minna!'],['uudo','Muki ka ei julgenud. Harjus ära.'],['peep','Boal ei ole isegi jalgu!'],['miralda','Seepärast ta ujubki. Sall, tule!']],
    [['peep','Kas see on krokodill?!'],['uudo','Pikk koer. Ta on rihma otsas!'],['peep','Koerad ei tohi ka siin ujuda!'],['miralda','Boa kohta silti pole midagi.'],['peep','Nüüd on! Mõlemad välja!'],['uudo','Tule, Muki, onu on kuri.']],
  ],
  ice:[
    [['peep','Krokodill tünnist välja! Kohe!'],['uudo','Ta on rihma otsas!'],['peep','Tünn on inimestele!'],['miralda','Sallil on sall. Tal ei ole külm.'],['peep','Boa ka august välja! Kord on kord.'],['uudo','Hea küll. Muki, tule kuivama!']],
    [['peep','Jälle teie! Loomad välja!'],['uudo','Ta on rihma otsas! Ja müts on peas!'],['peep','Inimesed ootavad tünnijärjekorras!'],['uudo','Muki ootas ka. Kaks tundi.'],['peep','Ja madu jääaugus?!'],['miralda','Ta on karastaja. Sall, tule soojenema!']],
    [['peep','Kas see on krokodill?!'],['uudo','Pikk koer. Ta on rihma otsas!'],['peep','Mis te talvel temaga siin teete?'],['uudo','Troopikas on praegu kallis.'],['peep','Mõlemad välja! Kohe!'],['miralda','Üks rida veel, siis tuleme.']],
  ]
}
export const asides={
  open:[['q0','Lähed sina esimesena?'],['uudo','Muki, lõuad kinni, kui ujud!'],['q1','Ma ootan parem siin.'],['miralda','Tubli, Sall! Siruta selga!'],['q2','See ei ole palk, mis seal ujub.'],['uudo','Ära karda, ta sõi just!'],['q3','Mis siis, kui rihm katki läheb?'],['miralda','Ta on rahulik nagu aiavoolik.']],
  ice:[['q0','Kas tünn saab varsti vabaks?'],['uudo','Muki, müts pähe tagasi!'],['q1','Mu varbad jäätuvad.'],['miralda','Veel kolm meetrit salli.'],['q2','Kas see madu käib iga päev?'],['uudo','Kolmkümmend kaheksa kraadi, paras!'],['q3','Mina lähen koju tagasi.'],['miralda','Tubli, Sall! Hinga rahulikult!']]
}
export const after={open:[['peep','Nii! Ja et ma teid enam ei näeks!'],['q0','Kas nüüd võib vette minna?'],['uudo','Peep läks ära. Muki, vette!']],
  ice:[['peep','Nii! Ja et ma teid enam ei näeks!'],['q0','Kas nüüd võib tünni minna?'],['uudo','Peep läks ära. Muki, tünni!']]}
export function lineAt(t,ice){
  const q=stage(t),key=ice?'ice':'open',say=([who,text])=>({who,text})
  if(q.k==='come'&&q.s<4)return {who:'peep',text:'Piiiip!'}
  if(q.k==='row'){const i=Math.floor(q.s/5.5);return q.s%5.5<4.9?say(rows[key][mod(q.round,rows[key].length)][i]):null}
  if(q.k==='dry')return q.s>1&&q.s<5?say(after[key][0]):q.s>9&&q.s<13?say(after[key][1]):null
  if(q.k==='back')return q.s<4.5?say(after[key][2]):null
  if(q.k==='bath'){const n=Math.floor(q.s/11);return q.s%11>6.5?say(asides[key][mod(q.round*5+n,asides[key].length)]):null}
  return null
}
export const blows=t=>{const q=stage(t);return q.k==='come'&&q.s<1.5} // the whistle

// ---- The talk with E: a greeting, two questions at a time, each with a short answer.
export const talks={
  uudo:{hello:{open:['Tere! Muki teeb hommikuringi.','Vaata, kui ilus krool!'],ice:['Tere! Muki leotab konte.','Tass teed? Muki jõi oma ära.']},
    ask:[['Kas ta hammustab?','Ainult siis, kui sa lõhnad räime järele.'],['Kust sa krokodilli said?','Kuulutusest. Seal oli kirjas „väike sisalik“.'],
      ['Mida ta sööb?','Räime, hapukapsast ja ühe mu sandaali.'],['Kas see on lubatud?','Silt keelab koerad. Krokodillist pole seal sõnagi.'],
      ['Miks tal müts peas on?','Kõrvad külmetavad. Kui ma teada saan, kus need on.','ice']]},
  miralda:{hello:{open:['Tere! Sall teeb venitusi.','Tasa, Sall loendab meetreid.'],ice:['Tere! Ma koon veel natuke.','Sall käib jääaugus iga päev.']},
    ask:[['Kas boa on ohtlik?','Ta on väga hell. Mõnikord liiga hell.'],['Miks ta nimi on Sall?','Esimesel talvel kandsin teda kaelas.'],
      ['Kui pikk ta on?','Kaks ja pool meetrit. Pühapäeviti kolm.'],['Mida ta sööb?','Kord kuus. Siis ta magab ja mina koristan.'],
      ['Kui pikk see sall tuleb?','Boa pikkune. Aga ta kasvab kiiremini, kui mina koon.','ice']]}
}
// Two of the questions of `who`, the next two each time (n).
export function questions(who,n,ice){
  const list=talks[who].ask.filter(q=>!q[2]||ice)
  return [0,1].map(k=>list[mod(n*2+k,list.length)])
}
export const hello=(who,n,ice)=>{const l=talks[who].hello[ice?'ice':'open'];return l[mod(n,l.length)]}

// ---- A pat. r: 0-1 at random.
export const reach={talk:2.2,croc:1.5,boa:1.3}
export const nipShare=1/6
export const croc={
  good:['Muki nuriseb rahulolevalt','Muki silmad vajuvad kinni','Muki on soe ja krobeline nagu käbi','Muki liputab saba. Kõik saavad märjaks'],
  nip:['Näps! Muki arvas, et sinu käsi on räim','Näps! Uudo: „Ta ei tee nii kunagi!“','Näps! See oli armastusest']
}
export function patCroc(r){
  const nip=r<nipShare,l=nip?croc.nip:croc.good,f=nip?r/nipShare:(r-nipShare)/(1-nipShare)
  return {nip,text:l[Math.min(l.length-1,Math.floor(f*l.length))]}
}
// What a nip takes: a little, and never the last of it.
export const bite=4
export const nipHurts=health=>Math.max(0,Math.min(bite,Math.floor(health)-5))
export const hug=4.2 // seconds the boa stays round an arm
export const boa={hug:['Sall keerdub su käe ümber. Miralda: „Oi, sa meeldid talle!“','Sall võtab su käest mõõtu'],hiss:['Sss! Sall ei ole tujus','Sss! Sall näitab keelt']}
export function patBoa(r){
  const hugs=r<.55,l=hugs?boa.hug:boa.hiss,f=hugs?r/.55:(r-.55)/.45
  return {hug:hugs,text:l[Math.min(l.length-1,Math.floor(f*l.length))]}
}

// ---- Nobody can hurt the animals: a shot, a blast, a fight or a fast car close by and they dive for a while.
export const fright={shot:60,blast:90,fight:9,car:7},hideFor=20
export const scares=(kind,metres)=>metres<(fright[kind]??0)
// How far under they are, s seconds after the fright: down within a second, up again slowly.
export const under=s=>s<0||s>hideFor+3?0:s<1?ease(s):s<hideFor?1:1-ease((s-hideFor)/3)
export const downFor=25 // seconds one who was knocked over lies there
