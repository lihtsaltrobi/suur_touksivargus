import {DatabaseSync} from 'node:sqlite'
import {migrate,hasColumn} from './migrate.mjs'
import {countPaid,backed} from '../public/plugins/home/price-rules.js'
import {flatPlace} from './pieces.mjs'
import {createHash} from 'node:crypto'
import {validLayout,readLayout,wire,fresh} from '../public/plugins/home/layout.js'

// The browser keeps a random secret key. Only its hash is stored, and a short
// prefix of that hash names the flat publicly, so other players never see the key.
export const validKey=s=>typeof s==='string'&&/^[\w-]{22,64}$/.test(s)
export const hashKey=s=>createHash('sha256').update(s).digest('base64url')
export const flatId=hash=>hash.slice(0,12)

export function apartments(path=':memory:',limit=20000){
  let pieces=null // B2075: the paid furniture (server/pieces.mjs), given once it is there
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'apartment',[`
    CREATE TABLE IF NOT EXISTS apartments(owner TEXT PRIMARY KEY, layout TEXT NOT NULL, updated INTEGER)`, // B1621: step 1 is the schema from before the ledger
    db=>{if(!hasColumn(db,'apartments','more'))db.exec('ALTER TABLE apartments ADD COLUMN more TEXT')}]) // B2068: see layout.js wire
  const read=db.prepare('SELECT layout,more FROM apartments WHERE owner=?')
  const write=db.prepare('UPDATE apartments SET layout=?,updated=? WHERE owner=?'),whole=db.prepare('UPDATE apartments SET layout=?,more=?,updated=? WHERE owner=?')
  const insert=db.prepare('INSERT OR IGNORE INTO apartments(owner,layout,updated) VALUES (?,?,?)')
  const count=db.prepare('SELECT count(*) AS n FROM apartments')
  const get=owner=>{
    const row=read.get(owner)
    try{return row?readLayout(backed({...JSON.parse(row.layout),more:row.more?JSON.parse(row.more):null},pieces?.placed(flatPlace(owner))||{})):null}catch{return null}
  }
  return {
    close:()=>db.close(),
    get,
    with(store){pieces=store},
    // Buying creates the empty starter flat once. A second purchase keeps the saved one.
    // may() (B1377) is asked only for a new flat; false writes nothing.
    buy(owner,now,may=()=>true){
      if(get(owner))return {layout:get(owner)}
      if(count.get().n>=limit)return {error:'No flats left for sale'}
      if(!may(now))return {error:'Too many new flats · try again later'}
      insert.run(owner,JSON.stringify(fresh()),now)
      return {layout:get(owner)}
    },
    // who: the player who saves, whose pieces may be put there.
    save(owner,layout,now,who=''){
      if(!read.get(owner))return {error:'Buy the flat first'}
      const clean=validLayout(layout)
      if(!clean)return {error:'Layout rejected'}
      const place=flatPlace(owner),want=countPaid(clean),lack=layout.more===undefined?[]:pieces?.claim(who,place,want)??Object.keys(want)
      if(lack.length)return {error:'ese ei ole enam sinu laos',lack}
      const {more,...base}=wire(clean)
      // B2068: a page from before it knows only the first part and says nothing of more: that stays as it is.
      if(layout.more===undefined)write.run(JSON.stringify(base),now,owner)
      else whole.run(JSON.stringify(base),more&&JSON.stringify(more),now,owner)
      const kept=get(owner),freed=pieces?.release(who,place,countPaid(kept))||0
      return {layout:kept,moved:freed>0||Object.keys(want).length>0}
    }
  }
}
