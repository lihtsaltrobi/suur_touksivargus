// B2090: the shared big projects (public/project-rules.js), kept in the graffiti database file beside the purse, whose connection and
// transaction this store shares: the euros from the purse, the share and the state are one write, or none of it happens. Every act carries the
// page's own mark (key), kept with it in the same write. A project goes on by the clock: whoever looks first (or the tick) takes it to this
// moment, and what is rolled then is written at once, so nobody can look twice for a better roll and a restart changes nothing.
// The money: what is put in leaves the purse for the project ('project-put'). What comes of it is split to the cent by what each has put in, the
// city's fund as one of them (who ''), and waits in project_purse, for those too who never come back. Out of it one's own money goes back as it is
// ('project-back'), and only then what was earned, under the caps of earn-rules.js ('project').
import {randomInt} from 'node:crypto'
import {migrate} from './migrate.mjs'
import * as Rules from '../public/project-rules.js'
import {keyOk,firmName} from '../public/business-rules.js'

const {R,DAY,kinds,ids,start,settle,open,split,voteOf,countOf,stageAt,nearSpot,dayOf}=Rules
const no=error=>({error}),wait='Oota, ühendus alles käib',stop=error=>Object.assign(Error(error),{said:error})
const dice=()=>randomInt(2**40)/2**40

export function projectStore(money,{luck=dice}={}){
  const db=money.db,tx=money.batch
  migrate(db,'project',[`
    CREATE TABLE project(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, state TEXT NOT NULL, begun INTEGER NOT NULL, ended INTEGER);
    CREATE TABLE project_part(run INTEGER NOT NULL, who TEXT NOT NULL, name TEXT NOT NULL, put INTEGER NOT NULL, got INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(run,who));
    CREATE INDEX project_part_who ON project_part(who);
    CREATE TABLE project_purse(who TEXT PRIMARY KEY, cents INTEGER NOT NULL, own INTEGER NOT NULL);
    CREATE TABLE project_done(who TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key))`])
  const S={
    run:db.prepare('SELECT * FROM project WHERE kind=? AND ended IS NULL ORDER BY id DESC LIMIT 1'),last:db.prepare('SELECT * FROM project WHERE kind=? AND ended IS NOT NULL ORDER BY id DESC LIMIT 1'),
    begin:db.prepare('INSERT INTO project(kind,state,begun) VALUES (?,?,?)'),save:db.prepare('UPDATE project SET state=?,ended=? WHERE id=?'),
    parts:db.prepare('SELECT who,name,put,got FROM project_part WHERE run=? ORDER BY at,rowid'),
    join:db.prepare('INSERT INTO project_part(run,who,name,put,got,at) VALUES (?,?,?,?,0,?) ON CONFLICT(run,who) DO UPDATE SET put=put+excluded.put,name=excluded.name'),
    got:db.prepare('UPDATE project_part SET got=got+? WHERE run=? AND who=?'),
    mine:db.prepare('SELECT p.run,p.put,p.got,r.kind,r.state,r.ended FROM project_part p JOIN project r ON r.id=p.run WHERE p.who=? AND r.ended IS NOT NULL ORDER BY p.run DESC LIMIT 6'),
    running:db.prepare('SELECT p.put,p.got FROM project_part p JOIN project r ON r.id=p.run WHERE p.who=? AND r.ended IS NULL'),
    purse:db.prepare('SELECT cents,own FROM project_purse WHERE who=?'),
    add:db.prepare('INSERT INTO project_purse(who,cents,own) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET cents=cents+excluded.cents,own=MAX(0,own+excluded.own)'),
    done:db.prepare('SELECT 1 n FROM project_done WHERE who=? AND key=?'),mark:db.prepare('INSERT INTO project_done(who,key,at) VALUES (?,?,?)'),
    oldDone:db.prepare('DELETE FROM project_done WHERE at<?')
  }
  let rev=1
  const players=rows=>rows.filter(r=>r.who),raisedOf=rows=>players(rows).reduce((n,r)=>n+r.put,0),weights=rows=>Object.fromEntries(players(rows).map(r=>[r.who,r.put]))
  const read=r=>r&&{id:r.id,s:JSON.parse(r.state)}
  const save=(h,ended=null)=>{S.save.run(JSON.stringify(h.s),ended,h.id);rev++}
  // A payment to everybody at once; the last one also writes off what of one's own money was lost.
  const payer=h=>(cents,why)=>{
    const k=kinds[h.s.kind],rows=S.parts.all(h.id),before=rows.reduce((n,r)=>n+r.got,0),out=split(cents,rows,k.goal,before)
    rows.forEach((r,i)=>{
      S.got.run(out[i],h.id,r.who)
      if(r.who)S.add.run(r.who,out[i],why==='sale'?-Math.max(0,r.put*100-r.got-out[i]):0)
    })
  }
  // The running project of a kind, taken to now inside a transaction; null: the plot is free.
  function forward(kind,now){
    const h=read(S.run.get(kind));if(!h)return null
    if(now<h.s.until)return h
    const rows=S.parts.all(h.id),k=kinds[kind],raised=raisedOf(rows)
    settle(h.s,now,{raised,parts:weights(rows),luck,pay:(c,why,t)=>{fund(h,k,raised,t);payer(h)(c,why)},
      back(){for(const r of rows){S.got.run(r.put*100,h.id,r.who);S.add.run(r.who,r.put*100,0)}}})
    if(h.s.phase&&h.s.phase!=='raise')fund(h,k,raised,h.s.at)
    save(h,h.s.phase?null:now);return h.s.phase?h:null
  }
  // The city's fund takes what the players have left.
  function fund(h,k,raised,t){if(raised<k.goal&&!S.parts.all(h.id).some(r=>!r.who))S.join.run(h.id,'','Linna fond',k.goal-raised,t)}
  const all=now=>{if(ids.some(k=>{const r=S.run.get(k);return r&&now>=JSON.parse(r.state).until}))tx(()=>{for(const k of ids)forward(k,now)})}
  // What everybody may see: no identity, no single vote, no share but as a part of the votes.
  function site(kind){
    const r=S.run.get(kind),k=kinds[kind]
    if(!r){const l=S.last.get(kind),s=l&&JSON.parse(l.state);return {kind,phase:'',last:s?{name:s.name,ended:s.ended,at:l.ended,back:s.ended==='sold'?s.reserve+s.income+s.sold:0}:null}}
    const s=JSON.parse(r.state),rows=S.parts.all(r.id),raised=raisedOf(rows),v=voteOf(k,s),{votes,...rest}=s
    return {...rest,run:r.id,raised,holders:players(rows).length,...v?{vote:v.key,count:countOf(v.options,votes,weights(rows)).map(n=>Math.round(n/raised*1000)/10)}:{}}
  }
  const api={
    get rev(){return rev},
    sites(now){all(now);return ids.map(site)},
    mine(who,now){
      all(now);const q=S.purse.get(who)||{cents:0,own:0},parts={}
      for(const kind of ids){
        const r=S.run.get(kind);if(!r)continue
        const rows=S.parts.all(r.id),me=rows.find(x=>x.who===who);if(!me)continue
        const s=JSON.parse(r.state);parts[kind]={put:me.put,got:me.got,vote:s.votes[who]??null,with:players(rows).map(x=>({name:x.name,put:x.put,me:x.who===who||undefined})).slice(0,40)}
      }
      return {cents:q.cents,own:Math.min(q.own,q.cents),parts,past:S.mine.all(who).filter(r=>!parts[r.kind]||r.ended).map(r=>({name:JSON.parse(r.state).name,kind:r.kind,put:r.put,got:r.got,ended:r.ended,how:JSON.parse(r.state).ended}))}
    },
    // B2227: what has come out of projects and waits, and one's own euros in those that run, less what has come back of them.
    worth(who){return Math.floor((S.purse.get(who)?.cents||0)/100)+S.running.all(who).reduce((n,r)=>n+Math.max(0,r.put-Math.ceil(r.got/100)),0)},
    // Whether who owns a part of the running project of a kind.
    holds:(who,kind)=>{const r=S.run.get(kind);return !!r&&S.parts.all(r.id).some(x=>x.who===who)},
    act(who,p,op,o,key,now){
      if(!who||!keyOk(key))return no(wait)
      if(S.done.get(who,key))return {again:true}
      if(!['put','vote','visit','ribbon','take'].includes(op))return no('?')
      try{return tx(()=>{
        const end=out=>{S.mark.run(who,key,now);return {did:op,...out}}
        if(op==='take'){
          for(const k of ids)forward(k,now)
          const n=o?.n,q=S.purse.get(who)||{cents:0,own:0};if(!Number.isSafeInteger(n)||n<1)throw stop('Kirjuta summa')
          if(n*100>q.cents)throw stop('Projektidest on sulle tulnud €'+Math.floor(q.cents/100))
          const back=Math.min(n,Math.floor(q.own/100)),earned=n-back;let st=null
          if(back){st=money.adjust(who,back,now,'cash','bourse','project-back');if(!st)throw stop(wait)}
          if(earned){st=money.earn(who,earned,now,'project');if(!st)throw stop('Korraga saad välja võtta €'+(back+money.room(who,earned,now,'project'))+'. Tunni pärast rohkem.')}
          S.add.run(who,-n*100,-back*100);return end({n,money:st})
        }
        const kind=o?.kind,k=Object.hasOwn(kinds,kind)?kinds[kind]:null;if(!k)throw stop('?')
        let h=forward(kind,now)
        if(op==='put'){
          const n=o.n;if(!Number.isSafeInteger(n)||n<1)throw stop('Kirjuta summa')
          // The page says which project it means: the one it showed may be over, or have begun, meanwhile.
          if((o.run??null)!==(h?.id??null))throw stop('Seis on muutunud. Vaata uuesti.')
          if(h&&h.s.phase!=='raise')throw stop('Raha kogumine on lõppenud')
          const raised=h?raisedOf(S.parts.all(h.id)):0,left=k.goal-raised;if(left<=0)throw stop('Kogu raha on juba koos')
          if(n>left)throw stop('Puudu on veel €'+left)
          if(n<Math.min(k.least,left))throw stop('Väikseim osa on €'+Math.min(k.least,left))
          if(!h){
            const name=firmName(o.name)||k.first,s=start(kind,name,now);h={id:Number(S.begin.run(kind,JSON.stringify(s),now).lastInsertRowid),s}
          }
          const card=o.card===true,st=money.adjust(who,-n,now,card?'bank':'cash',card?'card':'bourse','project-put')
          if(!st)throw stop((card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+n)
          S.join.run(h.id,who,String(p?.name||'Tallinlane').slice(0,24),n,now);S.add.run(who,0,n*100)
          if(raised+n>=k.goal)h.s.until=Math.min(h.s.until,now+R.full)
          save(h);return end({kind,n,money:st})
        }
        if(!h)throw stop('Praegu siin projekti ei ole')
        const s=h.s,me=S.parts.all(h.id).find(r=>r.who===who);if(!me)throw stop('See on osanike asi')
        if(op==='vote'){
          const v=voteOf(k,s);if(!v||v.key!==o.vote)throw stop('See hääletus on läbi')
          if(!Number.isSafeInteger(o.i)||!v.options[o.i])throw stop('?')
          s.votes[who]=o.i;save(h);return end({kind,i:o.i})
        }
        if(!nearSpot(k,s.phase,p,2)||p.ride||p.seat||p.dead)throw stop(op==='visit'?'Mine jalgsi ehitusplatsi väravasse':'Mine ukse ette')
        if(op==='visit'){
          if(stageAt(k,s)<0)throw stop('Praegu ei ole midagi üle vaadata')
          const day=dayOf(now);if(s.visitDay===day)throw stop('Täna käis siin juba '+s.visitor)
          if(s.visits>=R.most)throw stop('See etapp on juba üle vaadatud')
          s.visits++;s.visitDay=day;s.visitor=String(p.name||'osanik').slice(0,24);save(h);return end({kind})
        }
        if(s.phase!=='wait'||now<s.openAt)throw stop('Linti veel lõigata ei saa')
        fund(h,k,raisedOf(S.parts.all(h.id)),now);open(s,now,luck,payer(h),String(p.name||'Osanik').slice(0,24));save(h);return end({kind})
      })}catch(e){if(e.said)return no(e.said);throw e}
    },
    tick(now){all(now);return rev},
    prune(now){S.oldDone.run(now-3*DAY)},
    // A test server: the projects as if ms more had passed.
    hurry(ms){tx(()=>{for(const kind of ids){const h=read(S.run.get(kind));if(!h)continue;for(const k of ['at','until','openAt','opened'])if(h.s[k])h.s[k]-=ms;h.s.visitDay='';save(h)}})},
    // For the tests: everything that is written of the money.
    books:()=>({runs:db.prepare('SELECT id,kind,state,ended FROM project').all().map(r=>({...r,state:JSON.parse(r.state)})),parts:db.prepare('SELECT run,who,put,got FROM project_part').all().map(r=>({...r})),purses:db.prepare('SELECT who,cents,own FROM project_purse').all().map(r=>({...r}))})
  }
  return api
}
