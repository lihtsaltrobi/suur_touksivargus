// B1801: whose side one takes at Vargamäe, as plain rules (tests/vargamae-rules.test.mjs): the four small jobs, what each leaves in the ditch, the
// meadow, the fence and the field, what the other neighbour does about it meanwhile, and the parish court where both pay. Every player
// has their own Vargamäe; what they did is saved. vargamae.js plays it. The figures are A. H. Tammsaare's, the words ours.
import {panels,stones,long} from './vargamae-place.js'
export const store='vargamae',reason='vargamae'
export const pay=10 // a small job; the whole quarrel, up to the court's end, is paid as a story (tale-rules.js)
export const spots=[92,106,120,134,148] // the plugs of mud, metres down the ditch, dug from the hill down
export const spades=3,full={clear:spots.length,fence:panels.n,stones:stones.length,boards:3}
export const wait=5*60 // seconds after which the other neighbour has had his turn

export const fresh=()=>({step:'idle',n:0,trick:false,clear:1,fence:0,stones:0,boards:0,a:0,p:0,since:0,court:0,last:'',at:0,news:''})
export const steps=['idle','kraav','kivid','aed','tamm','kohus']
const whole=(v,most)=>Math.max(0,Math.min(most,Math.floor(+v)||0))
export function revive(o){
  const s=fresh();if(!o||typeof o!=='object')return s
  s.step=steps.includes(o.step)?o.step:'idle';s.n=whole(o.n,9);s.trick=o.trick===true
  s.clear=whole(o.clear??1,full.clear);s.fence=whole(o.fence,full.fence);s.stones=whole(o.stones,full.stones);s.boards=whole(o.boards,full.boards)
  for(const k of ['a','p','court'])s[k]=whole(o[k],9999)
  s.since=whole(o.since,99);s.at=Number.isFinite(+o.at)&&+o.at>0?Math.floor(+o.at):0;s.last=steps.slice(1,5).includes(o.last)?o.last:'';s.news=steps.slice(1,5).includes(o.news)?o.news:'';return s
}
export const flooded=s=>s.boards>=full.boards
export const side=step=>step==='kraav'||step==='kivid'?'andres':step==='aed'||step==='tamm'?'pearu':''
// ---- What each of them wants done now, or ''.
export const due=s=>s.a>0&&s.p>0&&s.since>=3
export function offer(s,who){
  if(who==='andres')return s.clear<full.clear||s.boards?'kraav':s.stones<full.stones?'kivid':''
  return s.fence<full.fence?'aed':s.boards<full.boards?'tamm':''
}
export function take(s,step){if(s.step!=='idle'||step!=='kohus'&&offer(s,side(step))!==step||step==='kohus'&&!due(s))return false;s.step=step;s.n=0;s.trick=false;s.news='';return true}
export function quit(s){if(s.step==='idle')return false;s.step='idle';s.n=0;s.trick=false;return true}
// ---- One thing done. Each says whether it was one, and changes only what is this job's.
export function act(s,what){
  if(s.step==='kraav'){
    if(what==='spade'&&s.clear<full.clear){if(++s.n>=spades){s.n=0;s.clear++}return true}
    // Pearu throws one back when three are open, once.
    if(what==='mud'&&!s.trick&&s.clear>=3&&s.clear<full.clear){s.trick=true;s.clear--;s.n=0;return true}
    if(what==='pull'&&s.clear===full.clear&&s.boards){s.boards--;return true}
  }
  if(s.step==='kivid'){
    if(what==='stone'&&s.stones<full.stones&&!pig(s)){s.stones++;return true}
    if(what==='pig'&&pig(s)){s.trick=true;return true}
  }
  if(s.step==='aed'){if(what==='panel'&&s.fence<full.fence){s.fence++;return true}}
  if(s.step==='tamm'){
    if(what==='board'&&s.boards<full.boards){s.boards++;return true}
    if(what==='pull'&&s.boards&&s.boards<full.boards&&!s.trick){s.boards--;s.trick=true;return true} // Andres has one out again, once
    if(what==='sod'&&s.boards===full.boards&&s.n<spades){s.n++;return true}
  }
  return false
}
// The pig is among the potatoes after the second stone until it is driven off.
export const pig=s=>s.step==='kivid'&&s.stones>=2&&!s.trick
export const done=s=>s.step==='kraav'?s.clear===full.clear&&!s.boards:s.step==='kivid'?s.stones===full.stones:s.step==='aed'?s.fence===full.fence:s.step==='tamm'?s.boards===full.boards&&s.n>=spades:false
export function finish(s,now=0){
  if(!done(s))return 0
  s[side(s.step)[0]]++;s.since++;s.last=s.step;s.at=Math.floor(now);s.step='idle';s.n=0;s.trick=false;return pay
}
export function judged(s){if(s.step!=='kohus')return false;s.step='idle';s.n=0;s.since=0;s.a=s.p=0;s.court++;return true}
// ---- While one was away the other neighbour has answered.
export function answer(s,now){
  if(!s.last||s.step!=='idle'||now-s.at<wait)return ''
  const l=s.last;s.last=''
  if(l==='kraav')s.clear=2;if(l==='kivid')s.stones=1;if(l==='aed')s.fence=0;if(l==='tamm')s.boards=0
  s.news=l;return l
}
// Who tells of it.
export const teller=l=>side(l)
// ---- The watch by the fence: Andres dozes on his stone and looks up now and then. Seconds since the job began.
export const nap={every:13,look:3.4,warn:1.1}
export function awake(t){const s=t%nap.every;return s>nap.every-nap.look?'awake':s>nap.every-nap.look-nap.warn?'stirs':'asleep'}
export const where=s=>s.step==='kraav'?s.clear<full.clear?spots[s.clear]:long-17.3:0
export const says={
  offer:{
    kraav:'„Tere, võõras. Kui sul on käed, siis on sul ka tööd. Kraav on muda täis ja mina tean, kes ta täis ajas."\n\nAndres paneb sulle labida pihku.',
    dam:'„Pearu pani tammi kinni ja minu heinamaa on järv. Kaeva kraav puhtaks ja tõmba lauad eest. Kalu mul vaja ei ole."',
    kivid:'„Kraav jookseb. Nüüd kivid. Neli tükki, põllu pealt aia sisse. Kanna seljaga, mitte keelega. Keelega kannab Pearu."',
    aed:'„Kuule, sõber. See aed seisab valesti juba minu isa ajast. Viis jagu tuleb teisele poole kraavi tõsta. Tasa. Andres magab ühe silmaga."',
    tamm:'„Kraav on nii palju jooksnud, et tal on jalad haiged. Paneme talle kolm lauda ette, las puhkab. Andrese heinamaa saab juua."'},
  who:'„Nime ma ei ütle. Ta seisab sealsamas ja kübar on tal viltu."',
  day:'„Päeval? Veel parem. Öösel ta ju ootab meid."',
  none:{andres:'„Praegu on kõik korras. Küll Pearu selle eest hoolitseb, et see nii ei jää."',pearu:'„Aed on paigas ja tamm on kinni. Nii ilus, et hakkab igav. Tule siis, kui Andres on kõik ära rikkunud."'},
  busy:{andres:'„Töö ootab. Mina kaevan siin sõnadega edasi."',pearu:'„Mis sa minu juures seisad? Mind siin ei ole."'},
  other:{andres:'„Ma tean, et sa käisid Pearul abiks. Ta kiitis sind. See on halb märk."',pearu:'„Sina kaevasid Andresele kraavi. Pole viga. Igaüks eksib, mõni labidaga."'},
  paid:{kraav:'„Vesi jookseb! Las ta nüüd jookseb otse Pearu südametunnistusse. Seal on ruumi."',kivid:'„Vaat see on aed. Kivi seisab, kuhu ta pannakse. Kui Pearu ka nii teeks."',
    aed:'„Näed, kohe on õhku rohkem. Minu pool."',tamm:'„Ilus järv. Andres tahtis ikka mere äärde."'},
  rate:{andres:'„Siin on rubla. Linnas saad selle eest '+pay+' eurot."',pearu:'„Näe, rubla. Linnas on see '+pay+' eurot väärt. Andresele ära ütle."'},
  news:{kraav:'„Öösel käis kraavis keegi, kellel on labidas ja halb iseloom. Muda on tagasi."',kivid:'„Kolm kivi on jälle põllul. Pearu ütles, et maa värises."',
    aed:'„Andres tõstis aia tagasi. Ja veel pool sammu minu poole, ma mõõtsin."',tamm:'„Andres kiskus lauad välja ja küttis nendega ahju. Minu laudadega!"'},
  shout:{mud:'Oi, libises käest!',pig:'Põrsas, mine vaata, mis naabril on!',pigOut:'Notsu! Tule koju, seal ei osata süüa anda!',wake:'Kes seal koliseb?',caught:'Aed, seis! Tagasi oma kohale!',asleep:'Hrrr…',stirs:'Mm? Mis…',
    comes:'Miks kraav seisab? Pearu!',pulled:'Üks laud välja!',angry:'Minu heinamaa! Kohtusse!',proud:'Naaber, sul on nüüd paadisild!',moved:'Aed? See on alati seal seisnud.',clear:'Voolab! Pearu, kuula, kuidas voolab!',wall:'Pearu! Loe kive, kui numbreid tead!'},
  court:{call:'„Aitab! Nüüd läheme vallakohtusse. Mõlemad. Ja sina tuled tunnistajaks, sina ju tegid kõik ära."',
    ask:'Kohtumees lööb raamatu lahti. „Jälle teie. Tunnistaja, ütle lühidalt: kelle maa peal kraav jookseb?"'}
}
export const verdicts=[
  {id:'andres',say:'„Andrese."',reply:'„Siis vastutab Andres vee eest. Trahv kolm rubla. Pearu naeris kohtu ees. Kolm rubla."'},
  {id:'pearu',say:'„Pearu."',reply:'„Siis vastutab Pearu kraavi eest. Trahv kolm rubla. Andres ütles „ahah". Kolm rubla."'},
  {id:'ise',say:'„Kraav jookseb ise, neid ta ei kuula."',reply:'„Siis on kraav põgenik. Kinnipüüdmise kulu kolm rubla. Kummaltki."'}
]
export const after=['Andres: „Kuus rubla! Selle eest oleks saanud uue kraavi."\nPearu: „Minu kolm rubla olid uuemad."','Kohtumees: „Neljapäeval jälle?"\nMõlemad: „Muidugi." See on esimene asi, milles nad täna ühel nõul on.']
export const line=s=>{
  const l=(k,m,t)=>'Vargamäe · '+t+' '+Math.min(m,k)+'/'+m
  return s.step==='kraav'?s.clear<full.clear?l(s.clear,full.clear,'kaeva muda kraavist'):'Vargamäe · tõmba tammi lauad välja':s.step==='kivid'?pig(s)?'Vargamäe · aja Pearu siga kartulitest üle kraavi':l(s.stones,full.stones,'kivid põllult aeda'):
    s.step==='aed'?l(s.fence,full.fence,'tõsta aed üle kraavi · kui Andres vaatab, seisa'):s.step==='tamm'?s.boards<full.boards?l(s.boards,full.boards,'laudu tammi ette'):'Vargamäe · tambi mätas tammi peale':s.step==='kohus'?'Vargamäe · mine vallakohtu laua juurde':''
}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
const by=(who,voice,...texts)=>texts.map(text=>({who,voice,text})),A=(...t)=>by('Andres','m',...t),P=(...t)=>by('Pearu','m2',...t),J=(...t)=>by('Kohtumees','m2',...t)
const {offer:O,none:N,busy:B,other:H,paid:D,rate:M,news:E,shout:S,court:C}=says
export const voiced=[...A(O.kraav,O.dam,O.kivid,says.who,N.andres,B.andres,H.andres,D.kraav,D.kivid,M.andres,E.kraav,E.kivid,S.wake,S.caught,S.comes,S.pulled,S.angry,S.clear,S.wall,C.call),
  ...P(O.aed,O.tamm,says.day,N.pearu,B.pearu,H.pearu,D.aed,D.tamm,M.pearu,E.aed,E.tamm,S.mud,S.pig,S.pigOut,S.proud,S.moved),
  ...J(C.ask,...verdicts.map(v=>v.reply)),...A('„Kuus rubla! Selle eest oleks saanud uue kraavi."'),...P('„Minu kolm rubla olid uuemad."','„Muidugi."'),...J('„Neljapäeval jälle?"')]
