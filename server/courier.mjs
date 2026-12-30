// B1945: the courier job on the server (rules: public/courier-rules.js). It gives the order, measures the walk with the
// map's own route planner, keeps the clock, chooses what happens on the way, judges the parcel by its own copy of the
// player and pays. One run per identity; it goes on over a reconnect. A restart of the server forgets the runs.
import {graph,plan} from '../public/taxi.js'
import {walks,joined} from '../public/trip-rules.js'
import {enclosed} from '../public/health-rules.js'
import {forecast} from '../public/weather.js'
import {steer,hold,blend} from '../public/weather-station-rules.js'
import * as R from '../public/courier-rules.js'

export const near=4+4 // the page's 4 m plus lag
export const step=250 // ms between two looks at a run
const forget=600000 // ms after which the next order starts over from the office

// ---- The streets round a customer: load(i,j) gives the /walks list of a tile, names(i,j) its [x,z,street,number] labels.
export function streets({load,names=async()=>[],radius=500}){
  const kept=new Map()
  async function make(at){
    const i=Math.round(at.x/300),j=Math.round(at.z/300)
    const list=await load(i,j),labels=[]
    // The names come after: an order does not wait for them.
    ;(async()=>{for(const [u,v] of [[0,0],[0,1],[0,-1],[1,0],[-1,0]])labels.push(...await names(i+u,j+v).catch(()=>[]))})()
    const ways=list.map(([width,,...flat])=>({width,line:flat.flatMap((v,k)=>k%2?[]:[[v,flat[k+1]]])}))
      .filter(w=>w.line.some(([x,z])=>Math.abs(x-at.x)<radius&&Math.abs(z-at.z)<radius))
    return region(joined(graph(walks(ways),.5)),labels,ways.filter(w=>w.width>=4))
  }
  return at=>{
    const key=Math.round(at.x)+','+Math.round(at.z)
    if(!kept.has(key)){const p=make(at);p.catch(()=>kept.delete(key));kept.set(key,p)}
    return kept.get(key)
  }
}
// roads: the car streets, where nobody waits for a parcel.
export function region(g,labels=[],roads=[]){
  const driven=q=>roads.some(w=>lineGap(w.line,q)<w.width/2+1)
  const crow=(a,b)=>R.gap(a,b)*1.3
  // Metres on foot, with the bits from and to the nearest path; never less than the straight line.
  function length(a,b){
    if(R.gap(a,b)<1)return 0
    const r=plan(g,a,b)
    if(!r||!r.points.length)return crow(a,b)
    const [s,e]=[r.points[0],r.points.at(-1)]
    return Math.max(R.gap(a,b),r.length+Math.hypot(s[0]-a.x,s[1]-a.z)+Math.hypot(e[0]-b.x,e[1]-b.z))
  }
  // The nearest house number, or the nearest street's name.
  function label(q){
    let best=null,d=150
    for(const l of labels)if(l[2]){
      const house=typeof l[3]==='string',m=Math.hypot(l[0]-q.x,l[1]-q.z)*(house?1:1.5)
      if(m<d){d=m;best=house?l[2]+' '+l[3]:/(tee|mnt|maantee|puiestee|pst|plats|väljak|park|tänav)$/i.test(l[2])?l[2]:l[2]+' tn'}
    }
    return best||'kõrvalmaja'
  }
  const nodes=[...new Set(g.segments.flatMap(s=>[s.a,s.b]))]
  // A corner of the paths min..max m from `at` whose walk ok() likes; a few tries only.
  function pick(at,min,max,random,ok){
    const list=nodes.filter(n=>{const d=Math.hypot(n.x-at.x,n.z-at.z);return d>=min&&d<=max})
    let tries=0
    for(let k=0;k<60&&tries<10&&list.length;k++){
      const [n]=list.splice(Math.floor(random()*list.length)%list.length,1),q={x:Math.round(n.x*10)/10,z:Math.round(n.z*10)/10}
      if(driven(q))continue
      tries++
      if(ok(q))return {...q,label:label(q)}
    }
    return null
  }
  return {
    length,
    // Where the customer went: a short walk from the old address.
    moved:(to,random)=>pick(to,45,110,random,q=>length(to,q)<=160),
    // A second parcel a small way round, and never at either end.
    second(from,to,random){
      const whole=length(from,to),mid={x:(from.x+to.x)/2,z:(from.z+to.z)/2}
      return whole<R.shortest?pick(to,30,60,random,q=>length(to,q)<=80)
        :pick(mid,0,90,random,q=>{const more=length(from,q)+length(q,to)-whole;return more>=12&&more<=60&&R.gap(q,from)>50&&R.gap(q,to)>40})
    }
  }
}
function lineGap(line,{x,z}){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],u=line[i][0]-a,v=line[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
    best=Math.min(best,Math.hypot(x-a-f*u,z-b-f*v))
  }
  return best
}
// How hard it rains now for everyone (0..1); snow does not soak a bag. climate: server/climate.mjs view(); a
// chosen weather blends in as on the pages (climate.js).
export const rainAt=(now,climate)=>{const g=skyAt(now,climate);return g.snow||climate.season==='winter'?0:g.rain}
export function skyAt(now,climate){
  const f=forecast(now/1000,climate.season),k=climate.weather
  return k?steer(f,k.kind,Math.max(0,Math.min(1,(now-k.until+hold)/1000/blend)),climate.season,now/1000):f
}

// around(at): the streets there; pay(uid,euros,now): the purse's new state or null; tier(uid): the bag bought; more(uid,euros): what the gang's district adds (B913); rain(now).
// open: a DEBUG or test server, where a page may say what the next trip gets (dev/courier-check.mjs).
export function courierKeeper({around,pay,tier=()=>0,more=(uid,n)=>n,rain=()=>0,random=Math.random,open=false}){
  const wishes=new Map(),runs=new Map(),turns=new Map(),r1=n=>Math.round(n*10)/10
  const turnOf=(uid,now)=>{const t=turns.get(uid);return t&&now-t.at<forget?t:{n:0,at:now,last:''}}
  const turn=(uid,now,o)=>turns.set(uid,{...turnOf(uid,now),...o,at:now})
  const goal=r=>r.picked?r.to:r.route.from
  const clear=uid=>runs.delete(uid)
  const mark=(r,p)=>{r.was={p,x:p.x,z:p.z,fall:p.fall||0,health:p.health,ride:p.ride,speed:p.speed,wear:p.wear||0,landed:p.landed,swim:!!p.swimming}}
  const spot=({x,z,label})=>({x,z,label})
  function view(r){
    if(!r||r.busy)return null
    const {pay,bonus,seconds,extra,add,state,fragile,picked,until,event}=r
    return {parcel:r.route.parcel,from:spot(r.route.from),to:spot(r.to),metres:Math.round(r.metres),pay,bonus,seconds,extra,add,state:r1(state),fragile,picked,until,event:r.shown?event:'',
      second:r.shown&&event==='extra'&&!r.got?r.spots.extra:null,dog:r.dog?{x:r1(r.dog.x),z:r1(r.dog.z)}:null}
  }
  // What happens on the way begins: the words for the page.
  function begin(r,p){
    r.shown=true
    const {event:k,route}=r,euros=R.added(route,k)
    if(k==='move'){
      const at={x:p.x,z:p.z},to=r.spots.move,more=Math.max(0,r.area.length(at,to)-r.area.length(at,r.to)),secs=Math.round(more/R.pace)
      r.to=to;r.add+=euros;r.seconds+=secs;r.until+=secs*1000;r.metres+=more
      return R.news.move(to.label,euros,secs)
    }
    if(k==='extra')return R.news.extra(r.spots.extra.label,euros)
    if(k==='dog'){r.dog={until:0,i:0,x:r.trail[0].x,z:r.trail[0].z};return R.news.dog()}
    return R.news.rain()
  }
  const hurt=(r,cause,points)=>R.damage(r,cause,points)>0?cause:''
  // What the server's copy of the player says about the parcel since the last look; one blow at a time.
  function judge(r,p,now){
    const w=r.was,dt=Math.min(1,(now-r.looked)/1000);r.looked=now
    if(!w||w.p!==p){mark(r,p);r.high=[];return ''}
    r.high.push({y:p.y,at:now});r.high=r.high.filter(h=>now-h.at<1500)
    const drop=Math.max(...r.high.map(h=>h.y))-p.y
    let cause=''
    if(p.fall&&p.fall-w.fall>1000)cause=drop>=3&&!p.ride&&!w.ride?'high':'fall'
    else if(w.ride&&p.ride===w.ride&&((w.speed||0)-(p.speed||0)>=6||(p.wear||0)-w.wear>=.15))cause='crash'
    else if(w.health-p.health>=4)cause='hit'
    else if(!p.ride&&!w.ride&&p.landed&&p.landed!==w.landed&&drop>=2)cause='jump'
    else if(p.swimming&&!w.swim)cause='swim'
    mark(r,p)
    if(cause&&now>=(r.sore||0)){r.sore=now+2000;const done=hurt(r,cause);if(done)return done}
    if(r.shown&&r.event==='rain'&&!p.umbrella&&!p.seat&&!p.bus&&!enclosed(p.ride)&&rain(now)>=R.enoughRain){
      const before=R.stage(r.state);if(R.damage(r,'rain',R.rainRate*dt)&&(R.stage(r.state)!==before||!r.wet)){r.wet=true;return 'rain'}
    }
    return ''
  }
  // The dog runs along the way the player went, so never through a house.
  function chase(r,p,now){
    const d=r.dog;d.until||=now+R.events.dog.seconds*1000
    let left=R.events.dog.speed*step/1000
    while(left>0&&d.i<r.trail.length){
      const q=r.trail[d.i],far=R.gap(d,q)
      if(far<=left){d.x=q.x;d.z=q.z;left-=far;d.i++}else{d.x+=(q.x-d.x)/far*left;d.z+=(q.z-d.z)/far*left;left=0}
    }
    if(R.gap(d,p)<=R.events.dog.bite){r.dog=null;return {hurt:hurt(r,'dog')}}
    if(now>=d.until||R.gap(d,p)>60){r.dog=null;return {say:R.escaped}}
    return {}
  }
  const here=(p,q)=>p.room==='city'&&R.gap(p,q)<=near
  return {
    view:uid=>view(runs.get(uid)),
    next:(uid,p,now)=>R.nextFor(turnOf(uid,now).n,p),
    async take(p,now){
      const uid=p.uid
      if(runs.has(uid))return {}
      const n=R.nextFor(turnOf(uid,now).n,p),route=R.routeFor(n),run={uid,n,route,to:route.to,state:100,busy:true}
      runs.set(uid,run)
      let area
      try{area=await around(route.to)}catch{area=region({nodes:new Map(),segments:[]})}
      if(runs.get(uid)!==run)return {}
      const start=route.walk||route.from,metres=area.length(start,route.to)
      Object.assign(run,{area,metres,start},R.offer(route,metres,tier(uid)),{busy:false})
      return {did:'take'}
    },
    pick(p,now){
      const r=runs.get(p.uid)
      if(!r||r.busy||r.picked)return {}
      if(!here(p,r.route.from))return {error:'Mine kollase tähise juurde · X katkestab'}
      r.spots={move:r.area.moved(r.route.to,random),extra:r.area.second(r.start,r.route.to,random)}
      r.event=R.choose(R.possible({metres:r.metres,rain:rain(now),spots:r.spots}),turnOf(p.uid,now).last,random)
      r.fragile=random()<R.fragileShare
      const o=wishes.get(p.uid)
      if(o){wishes.delete(p.uid);if(typeof o.fragile==='boolean')r.fragile=o.fragile;if(o.event===''||Object.hasOwn(R.events,o.event))r.event=o.event}
      if(r.event)turn(p.uid,now,{last:r.event})
      r.picked=now;r.until=now+(r.seconds+r.extra)*1000;r.looked=now;r.trail=[{x:p.x,z:p.z}];r.high=[];mark(r,p)
      return {did:'pick'}
    },
    second(p){
      const r=runs.get(p.uid),q=r?.spots?.extra
      if(!r?.picked||!r.shown||r.event!=='extra'||r.got||!here(p,q))return {}
      r.got=true;const euros=R.added(r.route,'extra');r.add+=euros
      return {did:'second',say:R.taken(euros)}
    },
    // Returns {did:'late'} or {did:'give', paid, money, words}; an error keeps the run.
    give(p,now){
      const r=runs.get(p.uid)
      if(!r?.picked)return {}
      if(now>r.until){clear(p.uid);return {did:'late'}}
      if(!here(p,r.to))return {error:'Mine kollase tähise juurde · X katkestab'}
      if((now-r.picked)/1000<R.soonest(r.metres,r.route.rail))return {error:'Klient alles paneb pükse jalga · proovi hetke pärast'}
      // On a trip that ends where the train stops, the customer may have left before the first look.
      if(r.event==='move'&&!r.shown)return {did:'event',say:begin(r,p)}
      const hurt=judge(r,p,now),left=(r.until-now)/1000,euros=more(p.uid,R.worth(r,left)),money=pay(p.uid,euros,now)
      clear(p.uid);turn(p.uid,now,{n:(r.n+1)%R.routes.length})
      return {did:'give',paid:money?euros:0,money,saved:R.saved(r,left),state:Math.round(r.state),hurt,words:R.thanks(r,random)}
    },
    wish(p,o,now){
      if(!open||!o||typeof o!=='object')return
      wishes.set(p.uid,o);if([0,1,2].includes(o.turn))turn(p.uid,now,{n:o.turn})
    },
    drop(p){return clear(p.uid)?{did:'drop'}:{}},
    // One look at every run on the road. find(uid): that player's snapshot now or undefined. Returns [{uid, …what is new}].
    tick(now,find){
      const out=[]
      for(const r of runs.values())if(r.picked){
        if(now>r.until){clear(r.uid);out.push({uid:r.uid,did:'late'});continue}
        const p=find(r.uid)
        if(!p||p.room!=='city'){r.was=null;r.looked=now;continue}
        const o={uid:r.uid,...tag('hurt',judge(r,p,now))},end=r.trail.at(-1)
        // After the train the way starts anew.
        if(R.gap(end,p)>200)r.trail=[{x:p.x,z:p.z}]
        else if(R.gap(end,p)>=.5)r.trail.push({x:p.x,z:p.z})
        if(r.dog)Object.assign(o,chase(r,p,now),{dog:true})
        else{while(r.trail.length>2&&R.gap(r.trail[0],p)>R.events.dog.back+2)r.trail.shift()}
        if(r.event&&!r.shown&&due(r,p)){o.did='event';o.say=begin(r,p)}
        if(r.shown&&r.event==='rain'&&r.wet&&r.state!==r.told&&now-(r.toldAt||0)>=1000)o.soak=true
        if(o.hurt||o.did||o.say||o.dog||o.soak){r.told=r.state;r.toldAt=now;out.push(o)}
      }
      return out
    }
  }
  function due(r,p){
    const from=R.gap(p,r.start),to=R.gap(p,r.to)
    if(to>R.far)return false // still in the other town
    if(r.metres<R.shortest)return to<200
    if(r.event==='dog')return from>25&&to>70&&!p.ride&&!p.seat&&r.trail.length>4&&R.gap(r.trail[0],p)>=R.events.dog.back-3
    return r.event==='rain'?from>8:from>25&&to>40
  }
}
const tag=(k,v)=>v?{[k]:v}:{}
