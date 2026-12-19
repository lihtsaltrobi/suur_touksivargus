import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {createHash} from 'node:crypto'
import {validLayout,fresh} from '../public/plugins/home/layout.js'

// The browser keeps a random secret key. Only its hash is stored, and a short
// prefix of that hash names the flat publicly, so other players never see the key.
export const validKey=s=>typeof s==='string'&&/^[\w-]{22,64}$/.test(s)
export const hashKey=s=>createHash('sha256').update(s).digest('base64url')
export const flatId=hash=>hash.slice(0,12)

export function apartments(path=':memory:',limit=20000){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'apartment',[`
    CREATE TABLE IF NOT EXISTS apartments(owner TEXT PRIMARY KEY, layout TEXT NOT NULL, updated INTEGER)`]) // B1621: step 1 is the schema from before the ledger
  const read=db.prepare('SELECT layout FROM apartments WHERE owner=?')
  const write=db.prepare('UPDATE apartments SET layout=?,updated=? WHERE owner=?')
  const insert=db.prepare('INSERT OR IGNORE INTO apartments(owner,layout,updated) VALUES (?,?,?)')
  const count=db.prepare('SELECT count(*) AS n FROM apartments')
  const get=owner=>{
    const row=read.get(owner)
    try{return row?validLayout(JSON.parse(row.layout)):null}catch{return null}
  }
  return {
    close:()=>db.close(),
    get,
    // Buying creates the empty starter flat once. A second purchase keeps the saved one.
    // may() (B1377) is asked only for a new flat; false writes nothing.
    buy(owner,now,may=()=>true){
      if(get(owner))return {layout:get(owner)}
      if(count.get().n>=limit)return {error:'No flats left for sale'}
      if(!may(now))return {error:'Too many new flats · try again later'}
      insert.run(owner,JSON.stringify(fresh()),now)
      return {layout:get(owner)}
    },
    save(owner,layout,now){
      if(!read.get(owner))return {error:'Buy the flat first'}
      const clean=validLayout(layout)
      if(!clean)return {error:'Layout rejected'}
      write.run(JSON.stringify(clean),now,owner)
      return {layout:clean}
    }
  }
}
