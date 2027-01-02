// B1367: the nightly backup and the restore from deploy/, run against a live server with its own databases.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readdirSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fresh} from '../public/plugins/home/layout.js'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'

const sh=(script,env,...args)=>execFileSync('bash',['deploy/'+script,...args],{env:{...process.env,TOUKS_LOCAL:'1',...env},encoding:'utf8'})

test('a backup taken while the server runs brings graffiti and a flat back after the files are wiped',{timeout:60000,skip:process.platform==='win32'&&'the script is for the server: Linux paths'},async t=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-backup-'))
  t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const graffitiDb=join(tmp,'graffiti.sqlite'),flatDb=join(tmp,'apartments.sqlite'),dir=join(tmp,'backups')
  const env={TOUKS_BACKUP_DIR:dir,TOUKS_DBS:`graffiti=${graffitiDb} apartments=${flatDb}`}
  const servers=new Set()
  t.after(()=>{for(const {socket,server} of servers){socket?.terminate();server.kill('SIGKILL')}})
  async function start(){
    const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:graffitiDb,APARTMENT_DB:flatDb,ELEVATION_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
    const running={server};servers.add(running)
    const socket=running.socket=new WebSocket('ws://127.0.0.1:'+await serverPort(server)),box=inbox(socket)
    await box.next()
    const ask=async(msg,key)=>{socket.send(JSON.stringify(msg));return (await box.next(m=>m[key]))[key]}
    return {ask,box,stop:async()=>{socket.terminate();const exit=once(server,'exit');server.kill();await exit;servers.delete(running)}}
  }
  const key='B'.repeat(32),pos={room:'city',x:0,y:0,z:0,a:0,look:0,name:'Andres'}
  const layout={...fresh(),wall:'#3d4a5c',items:[{t:'sofa',r:2,x:0,z:-2}]}
  let s=await start()
  assert.equal(await s.ask({pos,spray:{x:0,y:1.35,z:1,a:Math.PI,text:'Andres oli siin',color:2}},'sprayResult'),'Graffiti · 7 game days')
  const home={...pos,room:'home',z:3.5}
  assert.ok((await s.ask({pos:home,apartment:{open:key,buy:true}},'apartment')).flat)
  assert.equal((await s.ask({pos:home,apartment:{open:key,save:layout}},'apartment')).error,undefined)

  // Online copy while the server still holds both files open.
  assert.match(sh('backup.sh',{...env,TOUKS_BACKUP_DAY:'2026-12-16'}),/apartments-2026-12-16\.sqlite\.gz/)
  await s.stop()
  for(const f of [graffitiDb,flatDb])rmSync(f)
  s=await start() // a wiped server starts empty
  assert.equal((await s.ask({apartment:{open:key}},'apartment')).layout,null)
  await s.stop()

  assert.match(sh('restore.sh',env),/Restored .*apartments\.sqlite/)
  assert.ok(existsSync(flatDb+'.before-restore'),'the replaced file is kept')
  s=await start()
  assert.deepEqual((await s.ask({apartment:{open:key}},'apartment')).layout,layout)
  const tags=await s.ask({pos},'tags')
  assert.deepEqual(tags.map(g=>[g.text,g.color]),[['Andres oli siin',2]])
  await s.stop()

  // Six weeks of nights leave 7 daily and 4 weekly copies of each file.
  for(let d=0;d<42;d++)sh('backup.sh',{...env,TOUKS_BACKUP_DAY:new Date(Date.UTC(2027,0,1+d)).toISOString().slice(0,10)})
  const daily=readdirSync(join(dir,'daily')).sort(),weekly=readdirSync(join(dir,'weekly')).sort()
  assert.equal(daily.length,14)
  assert.equal(daily.at(-1),'graffiti-2027-02-11.sqlite.gz')
  assert.deepEqual(weekly.filter(f=>f.startsWith('graffiti')),['01-17','01-24','01-31','02-07'].map(d=>`graffiti-2027-${d}.sqlite.gz`),'the newest four Sundays')
  assert.equal(weekly.length,8)
  // Restore must find a copy that only a weekly still holds.
  assert.match(sh('restore.sh',env,'2027-01-17'),/graffiti-2027-01-17/,'a weekly restores too')
})
