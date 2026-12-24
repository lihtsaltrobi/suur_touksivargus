// B1798: what the short-video app Tiksu keeps (rules: public/tiksu-rules.js; who may ask what: server/msg/tiksu.mjs): the
// players' clips (rows of whole numbers, no pictures), one like and one view of an identity (B1368) for a clip, ready
// comments by their number, and what others' likes and views brought the maker. In its own tables of the shared database
// file, so the nightly backup takes them along. An identity never goes out of here.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {R,kinds,capText,badTape,keyOf,own,theirs,validSay} from '../public/tiksu-rules.js'
import {vehicles} from '../public/physics.js'
import {skiing} from '../public/ski.js'
import {validColor} from './state.mjs'

export const dayOf=now=>Math.floor((now+2*3600e3)/864e5) // a real day in Tallinn, as crew.mjs has it
const fail=error=>({error})
export function tiksuStore(path,money=null){
  const db=new DatabaseSync(path||':memory:')
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'tiksu',[`
    CREATE TABLE IF NOT EXISTS tiksu_clips(id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, name TEXT NOT NULL, caption TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS tiksu_clips_who ON tiksu_clips(who);
    CREATE TABLE IF NOT EXISTS tiksu_likes(clip TEXT NOT NULL, who TEXT NOT NULL, live INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(clip,who));
    CREATE TABLE IF NOT EXISTS tiksu_views(clip TEXT NOT NULL, who TEXT NOT NULL, PRIMARY KEY(clip,who));
    CREATE TABLE IF NOT EXISTS tiksu_talk(id INTEGER PRIMARY KEY AUTOINCREMENT, clip TEXT NOT NULL, who TEXT NOT NULL, name TEXT NOT NULL, say INTEGER NOT NULL, at INTEGER NOT NULL, UNIQUE(clip,who,say));
    CREATE TABLE IF NOT EXISTS tiksu_makers(who TEXT PRIMARY KEY, day INTEGER NOT NULL, posts INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 0, paid INTEGER NOT NULL DEFAULT 0, likes INTEGER NOT NULL DEFAULT 0, fame INTEGER NOT NULL DEFAULT 0, owed INTEGER NOT NULL DEFAULT 0)`])
  const q=s=>db.prepare(s),S={
    clip:q('SELECT * FROM tiksu_clips WHERE id=?'),add:q('INSERT INTO tiksu_clips(who,name,caption,kind,data,at) VALUES (?,?,?,?,?,?)'),
    list:q("SELECT id,who,name,caption,kind,at FROM tiksu_clips ORDER BY id DESC LIMIT ?"),ofWho:q('SELECT id FROM tiksu_clips WHERE who=? ORDER BY id'),all:q('SELECT id FROM tiksu_clips ORDER BY id'),
    out:q('DELETE FROM tiksu_clips WHERE id=?'),noLikes:q('DELETE FROM tiksu_likes WHERE clip=?'),noViews:q('DELETE FROM tiksu_views WHERE clip=?'),noTalk:q('DELETE FROM tiksu_talk WHERE clip=?'),
    likeOf:q('SELECT live FROM tiksu_likes WHERE clip=? AND who=?'),like:q('INSERT INTO tiksu_likes(clip,who,live,at) VALUES (?,?,1,?)'),live:q('UPDATE tiksu_likes SET live=? WHERE clip=? AND who=?'),
    likes:q('SELECT COUNT(*) n FROM tiksu_likes WHERE clip=? AND live=1'),views:q('SELECT COUNT(*) n FROM tiksu_views WHERE clip=?'),talks:q('SELECT COUNT(*) n FROM tiksu_talk WHERE clip=?'),
    allLikes:q('SELECT clip,COUNT(*) n FROM tiksu_likes WHERE live=1 GROUP BY clip'),allTalk:q('SELECT clip,COUNT(*) n FROM tiksu_talk GROUP BY clip'),allViews:q('SELECT clip,COUNT(*) n FROM tiksu_views GROUP BY clip'),mine:q('SELECT clip FROM tiksu_likes WHERE who=? AND live=1'),
    view:q('INSERT OR IGNORE INTO tiksu_views(clip,who) VALUES (?,?)'),
    say:q('INSERT OR IGNORE INTO tiksu_talk(clip,who,name,say,at) VALUES (?,?,?,?,?)'),said:q('SELECT COUNT(*) n FROM tiksu_talk WHERE clip=? AND who=?'),
    talk:q('SELECT name,say,at FROM tiksu_talk WHERE clip=? ORDER BY id DESC LIMIT ?'),trim:q('DELETE FROM tiksu_talk WHERE clip=? AND id NOT IN (SELECT id FROM tiksu_talk WHERE clip=? ORDER BY id DESC LIMIT ?)'),
    maker:q('SELECT * FROM tiksu_makers WHERE who=?'),made:q('INSERT INTO tiksu_makers(who,day) VALUES (?,?)'),
    save:q('UPDATE tiksu_makers SET day=?,posts=?,last=?,points=?,paid=?,likes=?,fame=?,owed=? WHERE who=?')
  }
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
  // The maker's row brought to today: a new day counts anew, what is still due stays.
  function maker(who,now){
    let m=S.maker.get(who);const day=dayOf(now)
    if(!m){S.made.run(who,day);m=S.maker.get(who)}
    if(m.day!==day)Object.assign(m,{day,posts:0,paid:0,points:0,likes:0,fame:0})
    return m
  }
  const save=m=>S.save.run(m.day,m.posts,m.last,m.points,m.paid,m.likes,m.fame,m.owed,m.who)
  const wipe=id=>{const k=theirs(id);S.out.run(id);S.noLikes.run(k);S.noViews.run(k);S.noTalk.run(k)}
  // The clip a key names: {key, row} (row null for one of the house), or null.
  function find(s){
    const k=keyOf(s);if(!k)return null
    if(k.own)return {key:own(k.id),row:null}
    const row=S.clip.get(k.id);return row?{key:theirs(k.id),row}:null
  }
  // Somebody else's like or view: points, and out of them whole euros and reputation within the day's caps.
  function bring(who,kind,now){
    const m=maker(who,now),got={money:0,fame:0};let state=null
    m.points+=R.points[kind]
    const n=Math.min(Math.floor(m.points/R.perEuro),R.money-m.paid)
    if(m.paid>=R.money)m.points=0
    else if(n>0){
      m.points-=n*R.perEuro;m.paid+=n;got.money=n
    }
    if(kind==='like'){m.likes++;if(m.likes%R.likesPerFame===0&&m.fame<R.fame){m.fame++;m.owed++;got.fame=1}}
    save(m)
    return {...got,state,who}
  }
  // The purse has a transaction of its own (another connection to the same file), so it is asked after ours.
  function pay(got,now){
    if(!got||!got.money)return got
    try{got.state=money?.earn(got.who,got.money,now,'clip')??null}catch(e){console.error('tiksu pay',e.message)}
    if(!got.state)got.money=0
    return got
  }
  const counts=(key,own)=>({id:key,likes:S.likes.get(key).n,talk:S.talks.get(key).n,...own?{}:{views:S.views.get(key).n}})
  return {
    close:()=>db.close(),find,
    counts:key=>counts(key,key.startsWith('s:')),
    // One post: {cap, kind, n, hit, ride, color, f}. look and profile are the server's own of this player.
    post(who,name,look,profile,o,now){
      if(!who||!name)return fail('Vali enne nimi')
      if(!o||typeof o!=='object'||!Object.hasOwn(kinds,o.kind))return fail('Klipp on vigane')
      const bad=badTape(o);if(bad)return fail('Klipp on vigane')
      const ride=o.ride===''||typeof o.ride==='string'&&(Object.hasOwn(vehicles,o.ride)||skiing(o.ride))?o.ride:null
      if(ride===null||o.color!=null&&!validColor(o.color))return fail('Klipp on vigane')
      const data=JSON.stringify({kind:o.kind,n:o.n,hit:o.hit,ride,color:o.color??null,look:look&3,profile:profile||{},f:o.f})
      if(data.length>R.bytes+4000)return fail('Klipp on liiga suur')
      return tx(()=>{
        const m=maker(who,now)
        if(now-m.last<R.gap)return fail('Oota veel '+Math.ceil((R.gap-now+m.last)/1000)+' s')
        if(m.posts>=R.day)return fail('Täna on juba '+R.day+' klippi. Homme jälle!')
        m.last=now;m.posts++;save(m)
        const id=Number(S.add.run(who,name,capText(o.cap)||kinds[o.kind].caps[0],o.kind,data,now).lastInsertRowid)
        const mine=S.ofWho.all(who);for(const c of mine.slice(0,Math.max(0,mine.length-R.each)))wipe(c.id)
        const all=S.all.all();for(const c of all.slice(0,Math.max(0,all.length-R.keep)))wipe(c.id)
        return {id:theirs(id)}
      })
    },
    drop(who,s){const c=find(s);if(!who||!c?.row||c.row.who!==who)return fail('See pole sinu klipp');tx(()=>wipe(c.row.id));return {gone:c.key}},
    tape(s){const c=find(s);return c?.row?{id:c.key,...JSON.parse(c.row.data)}:null},
    // on: like or take it back. The first like of an identity alone brings the maker anything.
    like(who,s,on,now){
      const c=find(s);if(!who)return fail('Ühendus alles loob')
      if(!c)return fail('Seda klippi enam pole')
      if(c.row?.who===who)return fail('Enda klippi ei saa meeldida')
      let got=null
      tx(()=>{
        const had=S.likeOf.get(c.key,who)
        if(!had){if(on){S.like.run(c.key,who,now);if(c.row)got=bring(c.row.who,'like',now)}}
        else if(!!had.live!==!!on)S.live.run(on?1:0,c.key,who)
      })
      return {n:counts(c.key,!c.row),on:!!on,got:pay(got,now)}
    },
    seen(who,s,now){
      const c=find(s);if(!who||!c?.row||c.row.who===who)return null
      let got=null
      tx(()=>{if(S.view.run(c.key,who).changes)got=bring(c.row.who,'view',now)})
      return got&&{n:counts(c.key),got:pay(got,now)}
    },
    say(who,name,s,n,now){
      const c=find(s);if(!who||!name)return fail('Vali enne nimi')
      if(!c)return fail('Seda klippi enam pole')
      if(!validSay(n))return fail('Sellist kommentaari pole')
      return tx(()=>{
        if(S.said.get(c.key,who).n>=R.says)return fail('Ühe klipi alla '+R.says+' kommentaari')
        if(!S.say.run(c.key,who,name,n,now).changes)return fail('Selle juba ütlesid')
        S.trim.run(c.key,c.key,R.talk)
        return {n:counts(c.key,!c.row)}
      })
    },
    talk(s){const c=find(s);return c&&{id:c.key,list:S.talk.all(c.key,R.talk).map(r=>({name:r.name,say:r.say}))}},
    // Everything the app shows before a clip is opened.
    view(who,now){
      const by=rows=>new Map(rows.map(r=>[r.clip,r.n])),likes=by(S.allLikes.all()),talk=by(S.allTalk.all()),views=by(S.allViews.all())
      const list=S.list.all(R.keep).map(c=>{const id=theirs(c.id);return {id,name:c.name,cap:c.caption,kind:c.kind,at:c.at,likes:likes.get(id)||0,talk:talk.get(id)||0,views:views.get(id)||0,...c.who===who?{mine:true}:{}}})
      const house={};for(const [k,n] of likes)if(k.startsWith('s:'))(house[k]??=[0,0])[0]=n
      for(const [k,n] of talk)if(k.startsWith('s:'))(house[k]??=[0,0])[1]=n
      const m=who?maker(who,now):null
      return {list,house,liked:who?S.mine.all(who).map(r=>r.clip):[],today:m?{money:m.paid,most:R.money,posts:m.posts}:null}
    },
    // The reputation others' likes brought while the maker was away: handed over once.
    owed(who,now){return tx(()=>{const m=S.maker.get(who);if(!m?.owed)return 0;const n=m.owed;m.owed=0;save(m);return n})}
  }
}
