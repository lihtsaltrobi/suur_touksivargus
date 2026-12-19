// B1566: the programming work at the Industry62 desks on the server (rules in public/desk-rules.js, generated tickets in
// server/desk-gen.mjs). Per identity (p.uid): the tickets solved, today's and all-time desk pay in the graffiti database,
// so progress survives browsers; the open ticket with its right answer, the pause after a wrong answer and Koodiabi
// 3000's delegation in memory (a restart hands out a new ticket and stops the AI). The first six tickets are the
// hand-written ones, in order; then each comes from a fresh random seed at the player's level. Pay goes through the
// purse's earn() (server/money.mjs: each credit capped, the hourly bucket), never anything the client says.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {randomInt} from 'node:crypto'
import {tickets,check,solves,levels,levelOf,cooldown,minRead,today,ai,oops,questions} from '../public/desk-rules.js'
import {generate,judge,view} from './desk-gen.mjs'

// A hand-written ticket in the generated tickets' shape; its own rules judge it.
function starter(k){
  const t=tickets[k],many=!!t.findings
  return {id:t.id,kind:many?'log':'fix',title:t.title,story:t.story,legend:many?'Mida logi näitab?':'Vali õige rida',
    code:many?undefined:t.code('___'),data:many?t.log:undefined,options:t.options?.map(o=>o[0]),findings:t.findings?.map(f=>f[0]),
    many,mono:!many,pay:t.pay,starter:k}
}
const judgeStarter=(t,choice)=>({ok:solves(tickets[t.starter],choice),results:check(tickets[t.starter],choice).map(r=>({ok:r.ok,text:r.text}))})
// A choice of the right shape: an option's number, or for a log a list of distinct finding numbers.
function valid(t,choice){
  const n=(t.many?t.findings:t.options).length,one=i=>Number.isInteger(i)&&i>=0&&i<n
  return t.many?Array.isArray(choice)&&choice.length<=n&&choice.every(one)&&new Set(choice).size===choice.length:one(choice)
}

// earn(who,euros,now): the purse's earning, returning its new state or null when refused.
export function deskWork(path=':memory:',{earn=()=>null,rand=Math.random,seed=()=>randomInt(2**32)}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'desk',[`
    CREATE TABLE IF NOT EXISTS desk(who TEXT PRIMARY KEY, solved INTEGER NOT NULL, day TEXT NOT NULL, today INTEGER NOT NULL, earned INTEGER NOT NULL, updated INTEGER)`]) // B1621: step 1 is the schema from before the ledger
  const get=db.prepare('SELECT solved,day,today,earned FROM desk WHERE who=?')
  const put=db.prepare(`INSERT INTO desk(who,solved,day,today,earned,updated) VALUES (?,?,?,?,?,?)
    ON CONFLICT(who) DO UPDATE SET solved=excluded.solved,day=excluded.day,today=excluded.today,earned=excluded.earned,updated=excluded.updated`)
  const open=new Map(),cool=new Map(),bots=new Map() // identity -> {t,at} / until / the AI's state
  function row(who,now){
    const r=get.get(who),day=today(now)
    if(!r)return {solved:0,day,today:0,earned:0}
    return r.day===day?{...r}:{...r,day,today:0}
  }
  const save=(who,r,now)=>put.run(who,r.solved,r.day,r.today,r.earned,now)
  // Pay into the purse; what was really paid is counted as desk pay.
  function pay(who,r,euros,now){
    const money=euros>0?earn(who,euros,now):null,paid=money?euros:0
    r.today+=paid;r.earned+=paid
    return {money,paid}
  }
  const int=([a,b])=>a+Math.floor(rand()*(b-a+1))
  function aiView(who,now){
    const b=bots.get(who)
    if(!b)return {on:false,name:ai.name}
    return {on:true,name:ai.name,done:b.done,paid:b.paid,wrong:b.wrong,next:b.ask<0?Math.max(0,b.next-now):null,
      ask:b.ask<0?null:{q:questions[b.ask].q,options:questions[b.ask].options}}
  }
  return {
    close:()=>db.close(),
    // The first visit of an identity may bring the hand-written tickets this browser had already done (B867), never more.
    hello(who,done,now){
      if(get.get(who))return
      const r=row(who,now);r.solved=Number.isInteger(done)?Math.max(0,Math.min(tickets.length,done)):0
      save(who,r,now)
    },
    // What the desk shows: level, counts, today's pay, the pause, the open ticket (without its answer) and the AI.
    state(who,now){
      const r=row(who,now),level=levelOf(r.solved),o=open.get(who)
      return {level,solved:r.solved,today:r.today,earned:r.earned,pay:levels[level].pay,next:levels[level+1]?.from??null,
        cool:Math.max(0,(cool.get(who)||0)-now),ticket:o?view(o.t):null,ai:aiView(who,now)}
    },
    // A ticket for the desk: the open one again, or a new one. Returns an error text or null.
    next(who,now){
      const wait=(cool.get(who)||0)-now
      if(wait>0)return 'Ülemus vaatab sind kahtlustavalt · uus pilet '+Math.ceil(wait/1000)+' s pärast'
      if(open.has(who))return null
      const r=row(who,now)
      const t=r.solved<tickets.length?starter(r.solved):generate(seed(),levelOf(r.solved))
      if(!t)return 'Piletisüsteem jukerdab · proovi uuesti'
      open.set(who,{t,at:now})
      return null
    },
    // The answer to the open ticket. Returns an error text, or {ok, paid, results, up (the new level), money (purse state)}.
    answer(who,id,choice,now){
      const o=open.get(who)
      if(!o||o.t.id!==id)return 'Seda piletit pole enam laual'
      if(now-o.at<minRead)return 'Loe pilet enne läbi'
      if(!valid(o.t,choice))return 'Vali vastus'
      const {ok,results}=o.t.starter!==undefined?judgeStarter(o.t,choice):judge(o.t,choice)
      open.delete(who)
      if(!ok){cool.set(who,now+cooldown);return {ok,paid:0,results}}
      const r=row(who,now),was=levelOf(r.solved)
      r.solved++
      const {money,paid}=pay(who,r,o.t.pay,now)
      save(who,r,now)
      const up=levelOf(r.solved)>was?levelOf(r.solved):undefined
      return {ok,paid,results,up,money}
    },
    // Koodiabi 3000: start (at a desk), stop, and the answer to its question (1–4, at a desk). Returns an error text or a reply.
    delegate(who,now){
      if(bots.has(who))return {error:ai.name+' juba töötab'}
      bots.set(who,{next:now+ai.step,n:0,every:int(ai.every),ask:-1,done:0,paid:0,wrong:0,seen:now})
      return {text:ai.name+' võttis töö üle · tule vahepeal vaatama'}
    },
    // A test server's shortcut: the AI's tickets up to its next question are due now.
    hurry(who){const b=bots.get(who);if(b&&b.ask<0)b.next=-ai.step*ai.every[1]},
    recall(who){return bots.delete(who)?{text:ai.name+' pandi magama'}:{error:ai.name+' ei töötanud'}},
    pick(who,k,now){
      const b=bots.get(who)
      if(!b||b.ask<0)return {error:ai.name+' ei küsinud midagi'}
      if(![1,2,3,4].includes(k))return {error:'Vali 1, 2, 3 või 4'}
      const text=questions[b.ask].replies[k-1]
      Object.assign(b,{ask:-1,n:0,every:int(ai.every),next:now+ai.step,seen:now})
      return {text}
    },
    // The AI's work up to now: a ticket every ai.step, until it asks. Time away counts too, but only up to the next
    // question (3–5 tickets), so an absent player earns little. Returns {events, money} or null.
    step(who,now){
      const b=bots.get(who)
      if(!b||b.ask>=0||now<b.next)return null
      const events=[],r=row(who,now)
      let money=null
      while(b.ask<0&&now>=b.next){
        b.next+=ai.step;b.n++
        if(rand()<ai.mistake){b.wrong++;events.push({ok:false,text:oops[Math.floor(rand()*oops.length)]})}
        else{
          const got=pay(who,r,ai.pay(levelOf(r.solved)),now)
          if(got.money)money=got.money
          b.done++;b.paid+=got.paid
          events.push({ok:true,paid:got.paid,text:ai.name+' lahendas pileti'+(got.paid?' · +€'+got.paid:' · tasu jäi teenistuse limiidi taha')})
        }
        if(b.n>=b.every){b.ask=Math.floor(rand()*questions.length);events.push({ask:true,text:ai.name+' ootab sind arvuti taga: vali 1, 2, 3 või 4'})}
      }
      b.seen=now
      save(who,r,now)
      return {events,money}
    },
    // Old pauses, open tickets left for an hour and AIs nobody looked at for a day are forgotten.
    prune(now){
      for(const [k,t] of cool)if(t<now)cool.delete(k)
      for(const [k,o] of open)if(now-o.at>3600000)open.delete(k)
      for(const [k,b] of bots)if(now-b.seen>864e5)bots.delete(k)
    },
  }
}
