import {DatabaseSync} from 'node:sqlite'
import {dirname,join} from 'node:path'

export function elevationPath(env){
  if(env.ELEVATION_DB)return env.ELEVATION_DB
  if(env.OFFLINE||env.GRAFFITI_DB===':memory:')return ':memory:'
  return join(dirname(env.GRAFFITI_DB||'.'),'elevation.sqlite')
}

// 300 m tiles, 17x17 samples. Bump the table version when the projection or spacing changes.
const valid=g=>Array.isArray(g)&&g.length===289&&g.every(v=>Number.isFinite(v)&&v>=-10&&v<=400)
export function elevationCache(path=':memory:'){
  const pending=new Map(),recent=new Map()
  let db,read,write,trim
  try{
    db=new DatabaseSync(path)
    db.exec(`PRAGMA busy_timeout=200;
      CREATE TABLE IF NOT EXISTS terrain_v1(tile TEXT UNIQUE, grid TEXT NOT NULL)`)
    read=db.prepare('SELECT grid FROM terrain_v1 WHERE tile=?')
    write=db.prepare('INSERT OR REPLACE INTO terrain_v1(tile,grid) VALUES(?,?)')
    trim=db.prepare('DELETE FROM terrain_v1 WHERE rowid <= (SELECT max(rowid) FROM terrain_v1)-50000')
  }catch{console.warn('Elevation disk cache unavailable, using memory')}
  async function load(key,fetchGrid){
    let grid
    try{grid=JSON.parse(read?.get(key)?.grid??'null')}catch{}
    if(!valid(grid)){
      grid=await fetchGrid()
      if(!valid(grid))throw Error('Invalid elevation grid')
      try{
        const result=write?.run(key,JSON.stringify(grid))
        if(result&&result.lastInsertRowid%128===0)trim.run()
      }catch{console.warn('Could not store elevation tile')}
    }
    if(recent.size>=256)recent.delete(recent.keys().next().value)
    recent.set(key,grid)
    return grid
  }
  return {
    get(key,fetchGrid){
      if(recent.has(key))return Promise.resolve(recent.get(key))
      if(!pending.has(key))pending.set(key,load(key,fetchGrid).finally(()=>pending.delete(key)))
      return pending.get(key)
    },
    close(){db?.close()}
  }
}