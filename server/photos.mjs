import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {photo,prefix,caption,partyOf,dayOf,photoOfDay} from '../public/photo-rules.js'
import {whoOf} from './identity.mjs'

// B923: the photo wall shares the graffiti database file. A row keeps the JPEG, the author's
// game name, caption, optional fictional party and time; likes keep the liker's identity (B1368).
export function decode(url){
  if(typeof url!=='string'||!url.startsWith(prefix)||url.length>photo.chars)return null
  const text=url.slice(prefix.length)
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(text))return null
  const b=Buffer.from(text,'base64')
  // A JPEG starts with SOI and ends with EOI.
  return b.length>=4&&b.length<=photo.bytes&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff&&b.at(-2)===0xff&&b.at(-1)===0xd9?b:null
}
export function photoWall(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000;PRAGMA secure_delete=ON')
  migrate(db,'photos',[`
    CREATE TABLE IF NOT EXISTS photos(
      id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT, caption TEXT, party TEXT, image BLOB, at INTEGER, day TEXT
    );
    CREATE TABLE IF NOT EXISTS likes(photo INTEGER, voter TEXT, PRIMARY KEY(photo,voter))`]) // B1621: step 1 is the schema from before the ledger
  const insert=db.prepare('INSERT INTO photos(author,caption,party,image,at,day) VALUES (?,?,?,?,?,?)')
  const drop=db.prepare('DELETE FROM photos WHERE id NOT IN (SELECT id FROM photos ORDER BY id DESC LIMIT ?)')
  const orphans=db.prepare('DELETE FROM likes WHERE photo NOT IN (SELECT id FROM photos)')
  const rows=db.prepare('SELECT id,author,caption,party,at,day,(SELECT count(*) FROM likes WHERE photo=id) AS likes FROM photos ORDER BY id DESC')
  const one=db.prepare('SELECT author FROM photos WHERE id=?')
  const vote=db.prepare('INSERT OR IGNORE INTO likes(photo,voter) VALUES (?,?)')
  const mine=db.prepare('SELECT photo FROM likes WHERE voter=?')
  // Likes from before B1368 are keyed by the lower-cased name; the first identity liking under it adopts them.
  const adopt=db.prepare("UPDATE OR IGNORE likes SET voter=? WHERE voter=? AND voter NOT LIKE 'id:%'")
  const image=db.prepare('SELECT image FROM photos WHERE id=?')
  const total=db.prepare('SELECT coalesce(sum(length(image)),0) AS n FROM photos')
  const last=new Map() // player id and name -> last upload, so neither a rename nor a reconnect skips the wait
  const key=name=>name.toLowerCase()
  return {
    close:()=>db.close(),
    image:id=>Number.isSafeInteger(id)?image.get(id)?.image:undefined,
    stored:()=>Number(total.get().n), // B1376: bytes of JPEG kept
    share(p,o,now){
      if(!p.name)return 'Pick a name first'
      if(!o||typeof o!=='object')return 'No photo'
      const jpeg=decode(o.image)
      if(!jpeg)return 'Photo too large or not a JPEG'
      if(o.party!==undefined&&o.party!==''&&!partyOf(o.party))return 'Unknown party'
      const who=['#'+p.id,'@'+key(p.name)]
      if(who.some(k=>now-(last.get(k)??-Infinity)<photo.gap))return 'Camera recharging · wait a moment'
      for(const k of who)last.set(k,now)
      if(last.size>500)for(const [k,t] of last)if(now-t>=photo.gap)last.delete(k)
      const {lastInsertRowid}=insert.run(p.name,caption(o.caption),o.party||'',jpeg,now,dayOf(now))
      drop.run(photo.keep);orphans.run()
      return Number(lastInsertRowid)
    },
    like(p,id){
      if(!p.name)return 'Pick a name first'
      const row=Number.isSafeInteger(id)&&one.get(id)
      if(!row)return 'Photo gone'
      if(key(row.author)===key(p.name))return 'Your own photo'
      const w=whoOf(p)
      if(!w)return 'Not signed in'
      adopt.run(w,key(p.name))
      return vote.run(id,w).changes?null:'Already liked'
    },
    // What one player sees: the newest photos, the photo of the day and their own likes.
    view(now,p){
      const list=rows.all(),day=photoOfDay(list,dayOf(now))
      const shown=list.slice(0,photo.show)
      if(day&&!shown.some(q=>q.id===day))shown.push(list.find(q=>q.id===day))
      return {list:shown.map(({day:_,...q})=>q),day,mine:whoOf(p)?mine.all(whoOf(p)).map(r=>r.photo):[]}
    }
  }
}
