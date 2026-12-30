import {DatabaseSync} from 'node:sqlite'
import {dirname,join} from 'node:path'

export function elevationPath(env){
  if(env.ELEVATION_DB)return env.ELEVATION_DB
  if(env.OFFLINE||env.GRAFFITI_DB===':memory:')return ':memory:'
  return join(dirname(env.GRAFFITI_DB||'.'),'elevation.sqlite')
}

// 300 m tiles, 17x17 samples. Bump the table version when the projection or spacing changes (v2: B2060, server/land.mjs heights()).
const grid289=g=>Array.isArray(g)&&g.length===289&&g.every(v=>Number.isFinite(v)&&v>=-10&&v<=400)
// B1401: the land cover grids share the file in a table of their own.
// keep: the newest rows that stay. B2284: the tools that go through every highway of the country need more than the game (highway-audit.mjs).
export function elevationCache(path=':memory:',{table='terrain_v2',valid=grid289,what='elevation',keep=50000}={}){
  const pending=new Map(),recent=new Map()
  let db,read,write,trim
  try{
    db=new DatabaseSync(path)
    db.exec(`PRAGMA busy_timeout=200;
      CREATE TABLE IF NOT EXISTS ${table}(tile TEXT UNIQUE, grid TEXT NOT NULL)`)
    read=db.prepare(`SELECT grid FROM ${table} WHERE tile=?`)
    write=db.prepare(`INSERT OR REPLACE INTO ${table}(tile,grid) VALUES(?,?)`)
    trim=db.prepare(`DELETE FROM ${table} WHERE rowid <= (SELECT max(rowid) FROM ${table})-${Math.floor(keep)}`)
  }catch{console.warn('Elevation disk cache unavailable, using memory')}
  async function load(key,fetchGrid){
    let grid
    try{grid=JSON.parse(read?.get(key)?.grid??'null')}catch{}
    if(!valid(grid)){
      grid=await fetchGrid()
      if(!valid(grid))throw Error('Invalid '+what+' grid')
      try{
        const result=write?.run(key,JSON.stringify(grid))
        if(result&&result.lastInsertRowid%128===0)trim.run()
      }catch{console.warn('Could not store '+what+' tile')}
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
