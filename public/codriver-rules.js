// B1953: Kaardi-Heldur, the nervous navigator in the passenger seat: his temper, his memory and when he opens his mouth.
// Calm, then hurt, then shouting, then a sulk without a word, and in the end he gets out and walks. Good driving calms
// him. One line at a time: what weighs more cuts off what weighs less, his own bend call too. Pure, for codriver.js,
// the server (the broadcast field) and the tests. Times in seconds.
import {groups,linesFor,numbers,all} from './codriver-lines.js'
import {capacity,layouts} from './seats.js'

export const name='Kaardi-Heldur'
export const look={index:2,profile:{model:0,skin:0,hair:0,hairColor:6,gear:5,bag:0,jewel:0,fit:[7,8,1,5,1,2]}}
// mood: how he is; CALM below 25 of stress, SHOUT from 55, and at 125 he falls silent.
export const CALM=0,HURT=1,SHOUT=2,SULK=3,GOING=4
const HURTS=25,SHOUTS=55,FULL=125

// What the driver does: stress it brings, how much it weighs against other words (rank), and how long before the same
// thing is worth a word again. Good things have a negative stress.
export const deeds={
  person:{stress:34,rank:10,rest:3},water:{stress:45,rank:10,rest:5},wreck:{stress:40,rank:10,rest:8},
  car:{stress:20,rank:9,rest:2.5},crash:{stress:18,rank:9,rest:2.5},post:{stress:15,rank:8,rest:1.5},roof:{stress:14,rank:8,rest:30},
  redlight:{stress:15,rank:8,rest:4},wrongway:{stress:13,rank:7,rest:12},jump:{stress:8,rank:7,rest:6},ticket:{stress:12,rank:7,rest:15},flash:{stress:10,rank:7,rest:5},police:{stress:8,rank:6,rest:25},
  offroad:{stress:8,rank:6,rest:9},wrongturn:{stress:8,rank:6,rest:10},scrape:{stress:7,rank:6,rest:5},brake:{stress:5,rank:5,rest:12},
  toofast:{stress:5,rank:4,rest:22},slow:{stress:2,rank:2,rest:45},stop:{stress:1,rank:2,rest:50},
  good:{stress:-14,rank:2,rest:35},goodbend:{stress:-5,rank:2,rest:28},goodstop:{stress:-4,rank:3,rest:60}
}
export const mistake=k=>deeds[k]?.stress>0
// How long a line stands: time to read it.
export const span=text=>Math.min(5,Math.max(1.5,.9+text.length*.052))
export const PAUSE=.8 // the breath between the two halves of one remark

export function heldur({r=Math.random,at=0}={}){
  let stress=0,mood=CALM,shouted=false,cur=null,later=null,free=at,last='',clean=at,sulkAt=0,slips=0,nagAt=0,sighAt=0,idleAt=at+14,upsideAt=at+150+r()*300,asked=0
  const recent=[],rested=new Map(),counts={},log=[]
  const set=m=>{if(m===mood)return;if(m===SHOUT)shouted=true;mood=m}
  const settle=()=>set(stress>=SHOUTS?SHOUT:stress>=HURTS?HURT:CALM)
  // One of the lines, never the last one said and none of the ten before it while there is another.
  function choose(list){
    const text=l=>[l].flat()[0],open=list.filter(l=>text(l)!==last)
    if(!open.length)return null
    const fresh=open.filter(l=>!recent.includes(text(l)))
    if(fresh.length)return fresh[Math.floor(r()*fresh.length)%fresh.length]
    return open.reduce((a,b)=>recent.indexOf(text(b))<recent.indexOf(text(a))?b:a)
  }
  // The lines of his mood; when all of those have just been heard, the calmer ones too.
  function pool(kind,m){
    const own=linesFor(kind,m),heard=l=>recent.includes([l].flat()[0])
    return m>0&&m<SULK&&own.every(heard)?[...own,...linesFor(kind,m-1)]:own
  }
  // Out loud now, or not at all: true when it was said.
  function say(t,list,rank,kind,{call=null}={}){
    const line=list?.length?choose(list):null
    if(line===null)return false
    if(cur&&t<cur.end&&rank<=cur.rank)return false
    if(later&&t<later.at+.1&&rank<=later.rank)return false
    const [text,second]=[line].flat(),cut=!!cur&&t<cur.end
    if(cut)log.at(-1).cut=true
    speak(t,text,rank,kind,call)
    later=second?{at:cur.end+PAUSE,text:second,rank:Math.max(0,rank-2),kind}:null
    return true
  }
  function speak(t,text,rank,kind,call){
    cur={text,n:numbers.get(text),rank,kind,call,from:t,end:t+span(text)};free=cur.end
    last=text;recent.push(text);if(recent.length>10)recent.shift()
    idleAt=cur.end+16+r()*14
    log.push({t,mood,kind,text,cut:false});if(log.length>400)log.shift()
  }
  const h={
    get mood(){return mood},get stress(){return stress},get counts(){return counts},get log(){return log},get last(){return last},
    // What stands in the bubble now, or null.
    now:t=>cur&&t<cur.end?cur:null,
    // A deed of the driver's, the moment it happens. o.hard (0 to 1): how hard a crash was. True when he spoke.
    did(t,kind,{hard=.4}={}){
      const d=deeds[kind];if(!d)return false
      const bad=d.stress>0
      if(bad)clean=t
      if(t<(rested.get(kind)??-1))return false
      rested.set(kind,t+d.rest);counts[kind]=(counts[kind]||0)+1
      if(mood===GOING)return bad?h.nag(t):false
      stress=Math.max(0,Math.min(FULL+10,stress+(kind==='crash'||kind==='car'?d.stress*(.6+hard*.8):d.stress)))
      if(mood===SULK){
        if(!bad)return false
        if(d.stress>=7)slips+=d.stress>=30?2:1
        if(slips>=3){set(GOING);nagAt=t+8;asked=0;return say(t,linesFor('leave',SULK),11,'leave')}
        if(t<sighAt)return false
        sighAt=t+6;return say(t,linesFor('sigh',SULK),5,'sigh')
      }
      if(bad&&stress>=FULL){
        set(SULK);sulkAt=t;slips=0;sighAt=t+7
        return say(t,linesFor('sulk',SULK),11,'sulk')
      }
      const was=mood;settle()
      const m=bad?mood:was
      // Cut off in the middle of his own call.
      if(['crash','car','post','scrape','offroad'].includes(kind)&&cur?.call&&t<cur.end&&t-cur.from>.3&&r()<.4&&say(t,linesFor('cut',m),d.rank,'cut'))return true
      // He keeps count.
      const n=(counts.crash||0)+(counts.car||0)
      if(kind==='post'&&counts.post>1&&(counts.post<6||r()<.5)&&say(t,groups.posts[Math.min(counts.post,6)-2],d.rank,kind))return true
      if((kind==='crash'||kind==='car')&&n>1&&(n<6?r()<.45:r()<.2)&&say(t,groups.crashes[Math.min(n,6)-2],d.rank,kind))return true
      return say(t,pool(kind,m),d.rank,kind)
    },
    // A call of the road ahead (road-ahead-rules.js): group is callName(). In a sulk he only lets it pass.
    call(t,group,rank,o){
      if(mood>=SULK)return false
      if(cur&&t<cur.end+.25&&!(rank>cur.rank))return false
      if(!groups['call.'+group]&&group.includes('.'))group=group.split('.')[0]
      return say(t,linesFor('call.'+group,mood),rank,'call.'+group,{call:o||true})
    },
    // A set piece: hello, bye, back, start… Said over anything weaker.
    piece(t,group,rank=9){return say(t,linesFor(group,Math.min(mood,SULK)),rank,group)},
    nag(t){
      if(t<nagAt)return false
      nagAt=t+7;asked++
      return say(t,linesFor('stopnow',SULK),10,'stopnow')
    },
    // Some times a second. v: the speed (m/s); busy: seconds until the next thing on the road (Infinity: a quiet road).
    // Returns 'out' when he gets out, else ''.
    tick(t,dt,{v=0,busy=Infinity}={}){
      if(later&&t>=later.at){const l=later;later=null;speak(t,l.text,l.rank,l.kind,null)}
      const calm=t-clean
      if(mood!==SULK&&mood!==GOING&&v>4&&calm>5){stress=Math.max(0,stress-1.1*dt);const was=mood;settle();if(mood===CALM&&was!==CALM&&shouted){shouted=false;say(t,linesFor('calm'),3,'calm')}}
      if(mood===SULK){
        if(v>4&&calm>18&&t-sulkAt>24){stress=40;set(HURT);say(t,linesFor('thaw'),6,'thaw')}
        return ''
      }
      if(mood===GOING){
        if(v<1.2&&t>=free-.6){say(t,linesFor('out',SULK),12,'out');return 'out'}
        if(calm>25){stress=50;set(HURT);say(t,linesFor('stay',SULK),6,'stay')}
        else if(v>=1.2)h.nag(t)
        return ''
      }
      if(cur&&t<cur.end||later)return ''
      if(v>5&&calm>32&&t>(rested.get('good')??-1)&&busy>3){h.did(t,'good');return ''}
      if(v>5&&mood===CALM&&busy>7&&t>idleAt){
        if(t>upsideAt){upsideAt=t+480+r()*420;say(t,linesFor('upside'),2,'upside')}
        else say(t,linesFor('idle'),1,'idle')
      }
      return ''
    },
    hush(){cur=later=null},
    // Back after a walk: he has cooled down, but not all the way, and forgets nothing.
    fresh(t){stress=HURTS+5;set(HURT);shouted=true;slips=0;clean=t;cur=later=null}
  }
  return h
}

// ---- Where he sits: the front seat beside the driver of a closed vehicle (not a lorry's bunk nor a tank).
const cabs=new Set(['Truck','Rig','Timber','BinLorry','Dozer','Tank','Tractor','Bus','Troll'])
export const fits=type=>capacity(type)>0&&!cabs.has(type)&&layouts[type].seats[0][0]>.2&&!layouts[type].pose
// Free when no player sits there and no hitchhiker (hitch-rules.js).
export const seatFree=(taken,hitch)=>!taken.includes(1)&&hitch?.at!==1
// The broadcast field {m: mood 0 to 4, s: the number of the line in his bubble or -1}, only from the driver of a car
// that has a seat for him.
export function navOf(q){
  const n=q?.nav
  return n&&typeof n==='object'&&fits(q.ride)&&Number.isSafeInteger(n.m)&&n.m>=0&&n.m<=GOING&&Number.isSafeInteger(n.s)&&n.s>=-1&&n.s<all.length?{m:n.m,s:n.s}:undefined
}

// ---- The run „Sõida kaardilugejaga": from A to B on a real road, and his mark out of five.
// Where he waits with his map (x, z, and a as every heading: he looks along (-sin a, -cos a)).
export const posts=[
  {id:'kontor',name:'Toompuiestee',x:18.6,z:1.6,a:-2.27},
  {id:'pirita',name:'Merivälja tee',x:5607.2,z:-3265.2,a:1.34}
]
export const runs=[
  {id:'mere',name:'Kadriorust Piritale',about:'mere ääres, üks sild ja palju kiusatust kihutada',from:{x:3825,z:-1030,label:'Pirita tee'},to:{x:5597,z:-3264,label:'Pirita'},metres:2950},
  {id:'ringid',name:'Mustamäe ringid',about:'kolm ringteed ja üks viadukt',from:{x:-3160,z:4519,label:'Sõpruse pst'},to:{x:-312,z:3288,label:'Tondi'},metres:3450},
  {id:'nomme',name:'Üle Nõmme mäe',about:'kitsad tänavad, mägi ja järsud kurvid',from:{x:-3851,z:4660,label:'Akadeemia tee'},to:{x:-4277,z:6179,label:'Hiiu'},metres:3400},
  {id:'haanja',name:'Haanja käänakud',about:'üle kahekümne kurvi Võrumaa küngastel',from:{x:136633,z:188098,label:'Haanja tee'},to:{x:140318,z:187839,label:'Haanja'},metres:4300}
]
export const runOf=id=>runs.find(q=>q.id===id)||null
export const START=30,GOAL=28
// The sum of what went wrong against the length: a mark, with the worst first in the list of complaints.
export const words={crash:'mütsu vastu asju',car:'pihta teisele autole',person:'pihta inimesele',post:'maha sõidetud posti',scrape:'kriimu',offroad:'korda teelt väljas',
  redlight:'punast tuld',wrongway:'korda vastassuunas',wrongturn:'valet pööret',brake:'äkkpidurdust',jump:'lendu',roof:'katust',water:'ujumist',ticket:'trahvi',flash:'kaamerapilti',police:'korda politsei kannul',
  toofast:'korda liiga kiiresti',slow:'korda liiga aeglaselt',stop:'mõttetut peatust',wreck:'romu'}
export function graded(counts,metres){
  const list=Object.entries(counts).filter(([k,n])=>n>0&&mistake(k)).map(([k,n])=>({k,n,cost:n*deeds[k].stress,text:n+' × '+words[k]})).sort((a,b)=>b.cost-a.cost)
  const cost=list.reduce((s,q)=>s+q.cost,0)/Math.max(1,Math.sqrt(metres/3000))
  return {grade:cost<=10?5:cost<=38?4:cost<=85?3:cost<=160?2:1,cost:Math.round(cost),list}
}
export const pays=[0,0,5,10,15,20]
export const better=(a,b)=>!b||a.grade>b.grade||a.grade===b.grade&&(a.cost<b.cost||a.cost===b.cost&&a.time<b.time)
// What is kept for a player: met once, muted, the best of every run.
export function revive(s){
  const out={met:false,muted:false,best:{}}
  if(!s||typeof s!=='object')return out
  out.met=s.met===true;out.muted=s.muted===true
  for(const q of runs){const b=s.best?.[q.id];if(b&&[1,2,3,4,5].includes(b.grade)&&Number.isFinite(b.cost)&&b.cost>=0&&b.cost<1e6&&Number.isFinite(b.time)&&b.time>0&&b.time<1e5)out.best[q.id]={grade:b.grade,cost:Math.round(b.cost),time:Math.round(b.time)}}
  return out
}
