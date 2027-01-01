import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {dayMs} from '../public/clock.js'
import {still} from '../public/hushed-rules.js'

export function graffiti(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000;PRAGMA secure_delete=ON')
  migrate(db,'graffiti',[`
    CREATE TABLE IF NOT EXISTS tags(
      id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT, color INTEGER,
      x REAL, y REAL, z REAL, a REAL, expires INTEGER
    )`]) // B1621: step 1 is the schema from before the ledger
  const prune=db.prepare('DELETE FROM tags WHERE expires<=?')
  const insert=db.prepare('INSERT INTO tags(text,color,x,y,z,a,expires) VALUES (?,?,?,?,?,?,?)')
  const nearby=db.prepare('SELECT * FROM tags WHERE expires>? AND abs(x-?)<451 AND abs(z-?)<451')
  const occupied=db.prepare('SELECT 1 FROM tags WHERE abs(y-?)<1 AND (x-?)*(x-?)+(z-?)*(z-?)<4 LIMIT 1')
  const count=db.prepare('SELECT count(*) AS n FROM tags')
  return {
    close:()=>db.close(),
    prune:now=>prune.run(now),
    list:(tx,tz,now)=>nearby.all(now,tx*300,tz*300),
    spray(p,{x,y,z,a,text,color},now){
      if(typeof text!=='string')return 'Enter a message'
      text=[...text.replace(/\p{C}/gu,'').replace(/\s+/gu,' ').trim()].slice(0,32).join('')
      if(!text)return 'Enter a message'
      if(p.room!=='city'||!p.name||p.ride||p.carry||
        ![x,y,z,a].every(Number.isFinite)||Math.abs(a)>Math.PI||
        Math.hypot(x-p.x,z-p.z)>2.7||Math.abs(y-p.y-1.35)>.1||
        (p.x-x)*Math.sin(a)+(p.z-z)*Math.cos(a)<.1)return 'Face a nearby wall'
      if(still(x,z))return 'Here nobody paints' // B2378: by a memorial
      prune.run(now)
      if(occupied.get(y,x,x,z,z))return 'Already painted'
      if(count.get().n>=256)return 'No spray slots available'
      insert.run(text,[0,1,2,3].includes(color)?color:p.look,x,y,z,a,now+7*dayMs)
      return null
    }
  }
}