// B1928: the judge of the sing-along hall (public/plugins/rahvamaja). The server keeps the evening: which song is on and
// from when, who leads a verse on the stage, and how full the hall sounds. The pages send only what was tapped and when;
// the same rules (public/rhythm.js, songs.js, rules.js) are played again here, so nobody names a result of their own.
import {run,press,letGo,pass,percent} from '../public/rhythm.js'
import {cityEpoch} from '../public/clock.js'
import {songOf} from '../public/plugins/rahvamaja/songs.js'
import * as R from '../public/plugins/rahvamaja/rules.js'
import {guests} from '../public/plugins/rahvamaja/talk.js'

export const ROOM='rahvamaja',GAME='singalong'
const lateBy=4000,ahead=250,most=40 // ms a tap may come in late or early, and taps in one message
// tell(p,obj) to one player; members() the players in the hall; put(p,value,now) the shared board; view(p) that board for a
// player; reward(p,euros,now) says whether it was paid. open: a DEBUG or test server, where a page may begin the show now.
export function hallKeeper({tell=()=>{},members=()=>[],put=()=>({}),view=()=>({}),reward=()=>false,random=Math.random,epoch=cityEpoch,open=false}){
  let round=null,best=null,serial=0,shift=0,last=0
  const wants=new Set(),led=new Map()
  const say=(o,list=members())=>{for(const p of list)tell(p,o)}
  const seen=r=>r&&{id:r.id,song:r.song,start:r.start-shift,show:r.show,first:r.i===0,by:r.by||'',lead:r.lead}
  const evening=now=>Math.floor((now-epoch)/(45*60e3))
  const top=now=>best&&best.day===evening(now)?{voices:best.voices,song:best.song,names:best.names}:null
  // Who leads the verse: those who asked for it first, who has not been up for longest; else the host fetches anybody.
  function choose(now){
    const here=members(),asked=here.filter(p=>wants.has(p)),pool=asked.length?asked:random()<.5?here:[]
    const p=pool.toSorted((a,b)=>(led.get(a)||0)-(led.get(b)||0))[0]
    if(!p)return {npc:Math.floor(random()*guests.length)}
    wants.delete(p);led.set(p,now);return {id:p.id,name:p.name||'',asked:asked.length>0}
  }
  function begin(q,now){
    round={...q,song:q.song,end:q.start+songOf(q.song).seconds*1000,lead:choose(now),singers:new Map(),voices:R.from,sum:0,n:0,next:q.start+1000,told:R.from}
    say({round:seen(round)})
  }
  const guestLeads=()=>{round.lead={npc:Math.floor(random()*guests.length)};say({round:seen(round)})}
  const second=(r,now)=>(now-r.start)/1000
  function judge(r,at){
    const list=[]
    for(const [p,s] of r.singers){
      if(p.room!==ROOM)continue
      pass(s.run,second(r,at)-.4)
      s.past.push(R.look(s.run));if(s.past.length>6)s.past.shift()
      const q=R.lately(s.past.at(-1),s.past[0]);if(q!=null)s.q=q
      let idle=0;for(let i=s.run.next-1;i>=0&&s.run.marks[i]==='miss';i--)idle++
      s.idle=idle>=R.quiet
      if(!s.idle&&s.q!=null)list.push(s.q)
    }
    r.voices=R.step(r.voices,list);r.sum+=r.voices;r.n++
    say({hall:{id:r.id,voices:Math.round(r.voices),who:[...r.singers].filter(([p,s])=>p.room===ROOM&&!s.idle&&s.q!=null).map(([p,s])=>[p.id,Math.round(s.q*100)])}})
  }
  function close(r,now){
    round=null
    const voices=Math.round(r.sum/Math.max(1,r.n)),list=[...r.singers].filter(([p])=>p.room===ROOM)
    const rows=list.map(([p,s])=>{pass(s.run,1e9);return {p,s,percent:percent(s.run),share:s.run.chart.length/s.all}}).filter(q=>q.s.run.chart.length)
    const good=rows.filter(q=>q.percent>=R.boardShare&&q.share>.95)
    const was=top(now),record=good.length>0&&(!was||voices>was.voices)
    if(record)best={day:evening(now),voices,song:r.song,names:good.map(q=>q.p.name||'Keegi').slice(0,4)}
    const over={id:r.id,song:r.song,voices,singers:rows.length,record,best:top(now)}
    for(const p of members()){
      const q=rows.find(q=>q.p===p);let mine=null
      if(q&&q.share>.1){ // a note or two at the very end is no song
        const due=q.share>.6?R.pay(q.percent,voices):0,paid=due&&reward(p,due,now)?due:0
        const b=good.includes(q)?put(p,voices,now):null
        mine={percent:q.percent,row:q.s.run.best,paid,...b&&{own:!!b.record,first:!!b.first}}
      }
      tell(p,{over:{...over,mine}})
    }
    for(const p of members())tell(p,{board:view(p)})
  }
  return {
    get round(){return round},
    tick(now){
      now+=shift
      const here=members()
      for(const p of wants)if(p.room!==ROOM)wants.delete(p)
      if(!here.length){if(round&&!round.show)round=null;if(round&&now>round.end)round=null;return}
      if(now-last>60e3){last=now;for(const [p,t] of led)if(p.room!==ROOM&&now-t>36e5)led.delete(p)}
      if(!round){
        const q=R.slotAt(now,epoch)
        if(q&&now<q.start+songOf(q.song).seconds*1000-5000)begin(q,now)
        return
      }
      const r=round
      if(r.lead.id!=null&&!here.some(p=>p.id===r.lead.id))guestLeads()
      while(r.next<=now&&r.next<=r.end){judge(r,r.next);r.next+=1000}
      if(now>r.end+1200)close(r,now)
    },
    look(p,now){now+=shift;tell(p,{round:seen(round),best:top(now),board:view(p),next:R.nextShow(now,epoch)-shift,voices:round?Math.round(round.voices):null,want:wants.has(p)})},
    start(p,song,now){
      now+=shift
      if(p.room!==ROOM)return
      if(round)return tell(p,{no:'Laul juba käib'})
      if(!R.mayStart(now,song,epoch))return tell(p,{no:R.showAt(now,epoch)?'Õhtu juba käib, kohe tuleb laul':'Kohe algab õhtu, selle ette laul enam ei mahu'})
      begin({id:'s'+(++serial),song,start:now+R.lead,show:false,by:p.name||''},now)
    },
    want(p,on){if(p.room!==ROOM)return;on?wants.add(p):wants.delete(p);tell(p,{want:wants.has(p)})},
    // The one who was fetched may stay in the hall.
    refuse(p,now){now+=shift;if(round&&round.lead.id===p.id&&now<round.start)guestLeads()},
    // ev: [[ms into the song, 0 tap | 1 let go | 2 clap], …] in order.
    play(p,id,ev,now){
      now+=shift
      const r=round
      if(!r||r.id!==id||p.room!==ROOM||!Array.isArray(ev)||!ev.length||ev.length>most)return
      const at=now-r.start;let s=r.singers.get(p)
      for(const e of ev){
        if(!Array.isArray(e))return
        const [t,what]=e
        if(!Number.isInteger(t)||![0,1,2].includes(what)||t<(s?s.t:-1000)||t>at+ahead||t<at-lateBy)return
        if(!s){
          if(what===1)continue
          const whole=R.chart(r.song,r.lead.id===p.id),from=r.lead.id===p.id?0:t/1000-.2
          s={run:run(whole,from),all:whole.length,t,n:0,past:[],q:null,idle:false};s.past.push(R.look(s.run));r.singers.set(p,s)
        }
        if(++s.n>s.all*4+60)return
        s.t=t
        if(what===1)letGo(s.run,t/1000);else press(s.run,what===2?1:0,t/1000)
      }
    },
    leave(p){wants.delete(p);led.delete(p);round?.singers.delete(p)},
    singer:p=>round?.singers.get(p)||null,
    // A test server puts the clock of the hall forward, so that the show begins in `ms`.
    test(o,now){if(!open||!Number.isFinite(o?.show))return;round=null;shift+=R.nextShow(now+shift,epoch)-(now+shift)-o.show;say({round:null,next:now+o.show})}
  }
}
