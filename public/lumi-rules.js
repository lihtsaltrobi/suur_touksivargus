// B2099: the snow-shoveller's work in winter: where it is, how the snow of a path is kept, pushed, thrown and paid. Pure:
// the page (lumi.js), the server (server/lumi.mjs) and the tests use the same functions, so the page may move the snow
// at once and the server comes to the same.
//
// A path is a strip of the ground, len metres along its angle a and wide across it, in cells of C metres. A cell holds
// 0..FRESH units of snow of UNIT metres. What the shovel throws goes into the banks, one along each long side: bin i of
// a bank lies beside the cells of row i. Under the snow there may be ice (HITS blows a cell), and where there was ice
// sand is spread at the end.
import {rng} from './chores-rules.js'
import {headingOf} from './facing.js'
import {streets} from './night-plough-places.js'

export const C=.4,UNIT=.02,FRESH=8,HITS=2,MOST=70 // MOST: units a bin of a bank holds
export const reach={see:190,hear:240,talk:3,serverTalk:7,leave:70}
// The shovel: how far before the feet its blade is, half its length and width, what it holds (units), the pace of the legs
// with it empty and full.
export const blade={at:.74,deep:.3,half:.38,load:52,pace:[.5,.3]}
export const chop={reach:1.7,r:.46,every:380}
export const sand={at:.95,r:1.15,every:520,enough:.8}
export const slack=1.6 // metres the server's copy of a player may be behind
export const enough=.04 // the share of cells that may still have snow on them; a dusting of one unit does not count
// keep: how long a clean path stays so; each unit of new snow then takes `grow` seconds, `fall` while it snows; `work` is
// the same for a path somebody is working on in a snowfall. idle: a run nobody is at any more.
export const times={keep:12*60e3,grow:75,fall:40,kept:240,work:75,idle:3*60e3}
export const pay={snow:100,ice:.15,sand:.012,done:3,wish:2,most:30}

// ---- The places: each on a footpath two metres wide by a house.
// x,z the middle of the path, a its angle (0: along +x), house: the bank on the side of the wall (0 or 1).
const site=q=>({len:14,wide:2,...q,nu:Math.round((q.len||14)/C),nv:Math.round((q.wide||2)/C)})
export const sites=[
  site({id:'kalamaja',name:'Kalamaja majaesine',x:541.51,z:-803.43,a:1.848,house:1,who:'Kojamees Harri',by:'Naabrimutt Helmi',
    ask:'Lund tuli öösel rohkem kui mulle palka. Labidas on siin, kõnnitee on seal. Kuhu lumi läheb, on sinu ja naabrite vaheline asi.',
    thanks:'Nii puhas, et näen siit eelmise sajandi asfalti.',melted:'Kevad tegi su töö lõpuni. Tasuta.'}),
  site({id:'telliskivi',name:'Telliskivi hoovitee',x:98.38,z:-120.39,a:-.579,house:1,who:'Ühistu esimees Urve',by:'Naabrimutt Aino',
    ask:'Ühistu hääletas lume vastu üksteist poolt, null vastu. Lumi ei tulnud koosolekule. Nüüd on kord sinu käes.',
    thanks:'Kannan protokolli: lumi eemaldati, keegi ei kukkunud, kohvi ei pakutud.',melted:'Lumi sulas. Ühistu loeb selle oma saavutuseks.'}),
  site({id:'kadriorg',name:'Kadrioru majaesine',x:3240.45,z:-103.54,a:.318,house:1,who:'Majahoidja Valdur',by:'Naabrimutt Silvia',
    ask:'Eelmine lumelükkaja läks lõuna ajal suppi sööma. See oli kolmapäeval. Mis kuu kolmapäeval, ma ei mäleta.',
    thanks:'Ilus. Peaaegu kahju, et homme jälle sajab.',melted:'Läks ise ära, viisakas lumi.'}),
  site({id:'lasnamae',name:'Laagna paneelmaja esine',x:5751.64,z:-93.47,a:-1.977,house:0,who:'Haldur Merle',by:'Naabrimutt Raissa',
    ask:'Kindlustus maksab ainult siis, kui keegi kukub. Mina tahan, et keegi ei kukuks. Paberitöö, saad aru.',
    thanks:'Kogu trepikoda vaatas aknast. Neljas korrus andis plussi.',melted:'Sulas. Panen kirja, et loodus täitis lepingu.'}),
  site({id:'mustamae',name:'Mustamäe korrusmaja tee',x:-2270,z:3805.98,a:.013,house:1,who:'Kojamees Kaljo',by:'Naabrimutt Endla',
    ask:'Kolmkümmend talve olen seda teed lükanud. Selg ütles täna, et kolmkümmend üks on sinu number.',
    thanks:'Käib küll. Mina oleks alustanud teisest otsast, aga mina olen alati alustanud teisest otsast.',melted:'Sulas ära. Nii lõpevad kõik minu suured tööd.'})
]
// B2280: a car on a street of the night round that the plough has walled in (night-plough-places.js): the strip before it is cleared with the
// shovel, the snow goes to the pavement and not back onto the street (the side `house`). The owner asks and watches; no ice, no sand.
const owners=[
  {who:'Autoomanik Kaupo',ask:'Öösel läks siit sahk mööda. Minu auto on see valge küngas. Ja see kõrval ka natuke.',thanks:'Näe, punane! Ma olin juba unustanud.'},
  {who:'Autoomanik Triin',ask:'Kell kaheksa on hambaarst. Kui autot ei ole, siis pean minema. Ei, oota, aita ikka.',thanks:'Aitäh. Hambaarst tänab ka.'},
  {who:'Autoomanik Mihkel',ask:'Navigatsioon ütleb, et auto on siin. Silm ütleb, et siin on hang.',thanks:'Navigatsioonil oli õigus. Ära talle ütle.'},
  {who:'Autoomanik Leelo',ask:'Ma ainult korraks parkisin. Novembris.',thanks:'Nüüd jätan ta koju. Kui ma teaks, kus kodu ees ruumi on.'},
  {who:'Autoomanik Priit',ask:'Mul on talverehvid, neljavedu ja kaks meetrit lund ees. Kaks esimest ei aita.',thanks:'Sõidab! Noh, varsti sõidab.'},
  {who:'Autoomanik Galina',ask:'Ära kaapa värvi. See on ainus asi, mis autot koos hoiab.',thanks:'Värv on alles. Auto ka. Ime!'},
  {who:'Autoomanik Rasmus',ask:'Kaevasin ise ka. Vale auto välja. Naaber oli rõõmus.',thanks:'See on päriselt minu oma! Number klapib.'}
]
export const digs=streets.flatMap(q=>q.digs.map((d,i)=>({street:q.id,title:q.title,i,d}))).map(({street,title,i,d},n)=>({...site({id:'auto-'+street+'-'+i,name:title,len:4.4,wide:1.6,x:d.x,z:d.z,a:d.a,house:d.house,melted:'Lumi sulas ise ära. Auto on alles.',...owners[n%owners.length]}),street,u:d.u,car:d.car}))
export const all=[...sites,...digs],byId=Object.fromEntries(all.map(s=>[s.id,s]))
export const cells=s=>s.nu*s.nv

// ---- Between the world and a path: u metres along it from its start, v across it from its middle.
export function local(s,x,z){const dx=x-s.x,dz=z-s.z,c=Math.cos(s.a),n=Math.sin(s.a);return [dx*c+dz*n+s.len/2,dz*c-dx*n]}
export function world(s,u,v){const c=Math.cos(s.a),n=Math.sin(s.a),l=u-s.len/2;return [s.x+l*c-v*n,s.z+l*n+v*c]}
export const middleOf=(s,i)=>[(Math.floor(i/s.nv)+.5)*C,(i%s.nv+.5)*C-s.wide/2]
// Where the one who asks stands (by the start, away from the wall) and the neighbour (by the wall, past the end).
export const askAt=s=>{const v=(s.house?-1:1)*(s.wide/2+1.3),[x,z]=world(s,-1.1,v),[tx,tz]=world(s,2.5,0);return {x,z,a:headingOf(tx-x,tz-z)}}
export const byAt=s=>{const v=(s.house?1:-1)*.2,[x,z]=world(s,s.len+1.7,v),[tx,tz]=world(s,s.len/2,0);return {x,z,a:headingOf(tx-x,tz-z)}}

// ---- The state of a path: {cells, ice, sand: Uint8Array, bank: [a, b] of nu bins each, gritty, wish, seed}.
// gritty: sand is wanted at the end; wish: the neighbour does not want the snow under the window.
export const empty=s=>({cells:new Uint8Array(cells(s)),ice:new Uint8Array(cells(s)),sand:new Uint8Array(cells(s)),bank:[new Uint8Array(s.nu),new Uint8Array(s.nu)],gritty:false,wish:false,seed:0})
// What this round has besides snow: ice in two of three, a wish in two of three; at least one of them always.
export function deal(s,st,seed){
  if(s.car)return Object.assign(st,{seed,wish:true,gritty:false,ice:st.ice.fill(0),sand:st.sand.fill(0)})
  const r=rng(seed*7919+13);r();const kind=seed%3
  st.seed=seed;st.ice.fill(0);st.sand.fill(0);st.wish=kind!==1;st.gritty=kind!==2
  if(st.gritty)for(let n=2+Math.floor(r()*2),k=0;k<n;k++){
    const u=(k+.25+.5*r())*s.len/n,v=(r()-.5)*(s.wide-.7),rad=.5+.3*r()
    for(let i=0;i<st.ice.length;i++){const [a,b]=middleOf(s,i);if(Math.hypot(a-u,b-v)<rad)st.ice[i]=HITS}
  }
  return st
}
export function fill(s,st,seed){
  const r=rng(seed+1);r()
  for(let i=0;i<st.cells.length;i++)st.cells[i]=FRESH-(r()<.35?1:0)
  st.bank[0].fill(0);st.bank[1].fill(0);return deal(s,st,seed)
}
export const fresh=(s,seed)=>fill(s,empty(s),seed)
export const mean=st=>{let n=0;for(const v of st.cells)n+=v;return n/st.cells.length}
export const offered=st=>mean(st)>=3

// ---- How far the work is.
export function left(st){
  let snow=0,ice=0,sanded=0
  for(let i=0;i<st.cells.length;i++){if(st.cells[i]>1)snow++;if(st.ice[i])ice++;if(st.sand[i])sanded++}
  const n=st.cells.length;return {snow:snow/n,ice,sand:sanded/n}
}
export function phase(st,l=left(st)){return l.snow>enough?'lumi':l.ice?'jaa':st.gritty&&l.sand<sand.enough?'liiv':'valmis'}
// The share done, for the line on the screen.
export function progress(st,l=left(st)){
  const all=phase(st,l);return all==='valmis'?1:Math.min(.99,all==='lumi'?1-l.snow:all==='jaa'?.99:l.sand/sand.enough)
}
// The tool that goes with it: the bar comes out before its time for each blow at bare ice.
export const toolOf=f=>f==='liiv'||f==='valmis'?'liiv':f==='jaa'?'kang':'labidas'

// ---- The shovel.
const ahead=(x,z,a,d)=>[x-Math.sin(a)*d,z-Math.cos(a)*d]
// The cells with snow under the blade of one at x,z who looks at a.
export function under(s,st,x,z,a,out=[]){
  out.length=0
  const [bx,bz]=ahead(x,z,a,blade.at),[u,v]=local(s,bx,bz),r=blade.half+blade.deep
  if(u<-r||u>s.len+r||Math.abs(v)>s.wide/2+r)return out
  const [fu,fv]=facing(s,a)
  for(let i=Math.max(0,Math.floor((u-r)/C));i<=Math.min(s.nu-1,Math.floor((u+r)/C));i++)for(let j=0;j<s.nv;j++){
    const k=i*s.nv+j;if(!st.cells[k])continue
    const du=(i+.5)*C-u,dv=(j+.5)*C-s.wide/2-v
    if(Math.abs(du*fu+dv*fv)<=blade.deep&&Math.abs(dv*fu-du*fv)<=blade.half)out.push(k)
  }
  return out
}
// The way one looks, along the path and across it.
export function facing(s,a){const x=-Math.sin(a),z=-Math.cos(a),c=Math.cos(s.a),n=Math.sin(s.a);return [x*c+z*n,z*c-x*n]}
// Snow of these cells onto the shovel, as much as it still holds. Returns the units taken.
export function scoop(st,list,load){
  let got=0
  for(const k of list){const n=Math.min(st.cells[k],blade.load-load-got);if(n>0){st.cells[k]-=n;got+=n}}
  return got
}
// The side a throw goes to: the one looked at, along the path the nearer one.
export function sideOf(s,x,z,a){const [,fv]=facing(s,a);return Math.abs(fv)>.3?(fv>0?1:0):local(s,x,z)[1]>0?1:0}
// The blade is past a long side: what is on it falls there by itself. The side or -1.
export function over(s,x,z,a){
  const [bx,bz]=ahead(x,z,a,blade.at),[u,v]=local(s,bx,bz)
  return u>-1&&u<s.len+1&&Math.abs(v)>s.wide/2+.12?(v>0?1:0):-1
}
export const rowOf=(s,x,z,a)=>{const [u]=local(s,...ahead(x,z,a,blade.at*.7));return Math.max(0,Math.min(s.nu-1,Math.floor(u/C)))}
// n units onto the bank of a side at row i: a heap whose slopes slide outwards.
export function heap(st,side,i,n){
  const b=st.bank[side]
  for(;n>0;n--){
    let best=-1,low=Infinity
    for(let k=Math.max(0,i-6);k<=Math.min(b.length-1,i+6);k++){const h=b[k]+Math.abs(k-i)*3;if(b[k]<MOST&&h<low){low=h;best=k}}
    if(best<0)return
    b[best]++
  }
}
// The height of a bank in metres: it packs under its own weight.
export const bankHeight=n=>.5*(1-Math.exp(-n*.03))

// ---- The ice and the sand.
// The nearest bare cell with ice within reach, or -1.
export function iceNear(s,st,x,z,far=chop.reach){
  const [u,v]=local(s,x,z);let best=-1,d=far
  if(u<-far||u>s.len+far||Math.abs(v)>s.wide/2+far)return -1
  for(let i=Math.max(0,Math.floor((u-far)/C));i<=Math.min(s.nu-1,Math.floor((u+far)/C));i++)for(let j=0;j<s.nv;j++){
    const k=i*s.nv+j;if(!st.ice[k]||st.cells[k]>1)continue
    const l=Math.hypot((i+.5)*C-u,(j+.5)*C-s.wide/2-v);if(l<d){d=l;best=k}
  }
  return best
}
// A blow at cell k. Returns {changed: the cells hit, off: how many of them are free now}.
export function strike(s,st,k){
  const [u,v]=middleOf(s,k),changed=[];let off=0
  for(let i=0;i<st.ice.length;i++){if(!st.ice[i]||st.cells[i]>1)continue;const [a,b]=middleOf(s,i);if(Math.hypot(a-u,b-v)<=chop.r){if(!--st.ice[i])off++;changed.push(i)}}
  return {changed,off}
}
// The cells a handful of sand falls on.
export function strew(s,st,x,z,a){
  const [px,pz]=ahead(x,z,a,sand.at),[u,v]=local(s,px,pz),out=[]
  for(let i=0;i<st.sand.length;i++){if(st.sand[i])continue;const [b,c]=middleOf(s,i);if(Math.hypot(b-u,c-v)<=sand.r)out.push(i)}
  return out
}

// ---- Snow that comes down: one more unit on each cell; banks sink a little. True once the path is as before.
export function snowOn(st){
  let full=true
  for(let i=0;i<st.cells.length;i++){if(st.cells[i]<FRESH)st.cells[i]++;if(st.cells[i]<FRESH)full=false;if(st.cells[i]>2)st.sand[i]=0}
  return full
}
export const sink=st=>{for(const b of st.bank)for(let i=0;i<b.length;i++)b[i]=Math.floor(b[i]*.88)}

// ---- What a worker has done: units off the path, those thrown to the right side, cells of ice, cells sanded.
export const run=(s,uid,now)=>({site:s,who:uid,id:0,load:0,snow:0,good:0,thrown:0,ice:0,sand:0,at:now})
export const wished=q=>q.thrown>=150&&q.good/q.thrown>=.7
const extras=s=>s?.car?{done:1,wish:1}:pay // a dig is a third of a path
export function payFor(q,done=false,wish=false){
  const n=q.snow/pay.snow+q.ice*pay.ice+q.sand*pay.sand,own=q.snow>=150
  return Math.min(pay.most,Math.floor(n+1e-9)+(done&&own?extras(q.site).done:0)+(done&&wish&&wished(q)?extras(q.site).wish:0))
}
export const payText=s=>{const n=(s?.car?s.len*s.wide:28)/C/C*(FRESH-.35)/pay.snow,q=extras(s);return 'kuni €'+Math.min(pay.most,Math.round(n+q.done+q.wish+(s?.car?0:4)))}

// ---- Short text for the net: a character a cell.
export const pack=a=>{let s='';for(const v of a)s+=String.fromCharCode(48+v);return s}
export function unpack(t,a,most){if(typeof t!=='string'||t.length!==a.length)return false;for(let i=0;i<a.length;i++)a[i]=Math.max(0,Math.min(most,t.charCodeAt(i)-48));return true}
export const full=st=>({c:pack(st.cells),i:pack(st.ice),s:pack(st.sand),b:[pack(st.bank[0]),pack(st.bank[1])],g:st.gritty?1:0,w:st.wish?1:0,n:st.seed})
export function read(s,st,o){
  const ok=o&&unpack(o.c,st.cells,FRESH)&&unpack(o.i,st.ice,HITS)&&unpack(o.s,st.sand,1)&&unpack(o.b?.[0],st.bank[0],MOST)&&unpack(o.b?.[1],st.bank[1],MOST)
  if(ok){st.gritty=!!o.g;st.wish=!!o.w;st.seed=+o.n||0}
  return !!ok
}

// ---- Words.
export const tips={ // what the neighbour says on the way
  begin:'Mitte minu akna alla! Mul on vaade.',
  bad:['See oli minu aken.','Enne lund ma nägin siit kõike.','Teisele poole, kullake. See teine.'],
  good:['Näe, oskab küll!','Vanasti oli lund rohkem. Ja labidaid.','Põlvedest! Labidas ei ole kohvitass.'],
  happy:'Aken jäi puhtaks! Siin on 2 eurot piruka jaoks.'
}
export const digTips={ // what the car's owner says on the way
  begin:'Viska kõnniteele! Tänav lükati just puhtaks.',
  bad:['Mitte tänavale! Sahk tuleb tagasi ja lükkab selle mulle.','Teisele poole, palun. Seal ei sõida keegi.'],
  good:['Ma näen juba numbrimärki!','Jätka. Kuskil seal on ka aknad.','Ettevaatust, peegel! Või oli see oks?'],
  happy:'Ja tänav jäi puhtaks! Siin on 1 euro kakao jaoks.'
}
export const chat={snowing:'Taevas saatis teise vahetuse.',ice:'All on jää. Kangiga, mitte kannaga.',sand:'Nüüd liiva! Kevadel küsin selle tagasi.',half:'Pool on puhas. Teine pool teab juba.'}
export const phases={lumi:'Lükka lumi ära',jaa:'Raiu jää lahti',liiv:'Puista liiva',valmis:'Anna labidas tagasi'}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
// The neighbours share their tips and so a voice; `chat` is said by all five, men and women, and has none.
const askers={kalamaja:'m',telliskivi:'w',kadriorg:'m2',lasnamae:'w',mustamae:'m2'}
export const voiced=[...sites.flatMap(s=>[s.ask,s.thanks,s.melted].map(text=>({who:s.who,voice:askers[s.id],text}))),...Object.values(tips).flat().map(text=>({who:'naaber',voice:'w2',text}))]
