// B2154: the middle level's files: how they are sent, packed into one archive, brought by the server and put in place of the ones before.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,utimesSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer,request} from 'node:http'
import {createHash} from 'node:crypto'
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib'
import {FORMAT,OLDEST,readable} from '../public/middle-rules.js'
import {middle,middlePath,sets} from '../server/middle.mjs'
import {bring,keep,nameOf,pack,packOf,tidy,wants} from '../server/middle-pack.mjs'
import {mapFiles,mapNumber} from '../tools/middle-map.mjs'

const temp=async run=>{const dir=mkdtempSync(join(tmpdir(),'middle-'));try{return await run(dir)}finally{rmSync(dir,{recursive:true,force:true})}}
const bytes=Buffer.from('some numbers '.repeat(500)),hash='0123456789'
function set(dir,{format=FORMAT,files={'0/1_-2':hash,'1/1_-2':hash},body=bytes}={}){
  for(const [key,h] of Object.entries(files)){mkdirSync(join(dir,key[0]),{recursive:true});writeFileSync(join(dir,`${key}.${h}.mid.br`),brotliCompressSync(body))}
  writeFileSync(join(dir,'index.json'),JSON.stringify({format,map:'m',files}))
}
async function serve(send,run){
  const server=createServer(async(q,r)=>{if(!await send(q.url,q,r))r.writeHead(418).end()});await new Promise(f=>server.listen(0,'127.0.0.1',f))
  const get=(path,takes)=>new Promise((f,no)=>request({port:server.address().port,host:'127.0.0.1',path,headers:takes?{'accept-encoding':takes}:{}},r=>{const l=[];r.on('data',d=>l.push(d));r.on('end',()=>f({status:r.statusCode,headers:r.headers,body:Buffer.concat(l)}))}).on('error',no).end())
  try{return await run(get,'http://127.0.0.1:'+server.address().port)}finally{await new Promise(f=>server.close(f))}
}

test('B2154: a file is sent as it lies there, and unpacked for a client that takes no br',()=>temp(async dir=>{
  set(dir);const name=`0/1_-2.${hash}.mid`
  await serve(middle(dir),async get=>{
    const list=JSON.parse((await get('/middle/index.json')).body);assert.deepEqual(list,{format:FORMAT,files:{'0/1_-2':hash,'1/1_-2':hash}})
    const a=await get('/middle/'+name,'gzip, br');assert.equal(a.headers['content-encoding'],'br');assert.match(a.headers['cache-control'],/immutable/);assert.deepEqual(brotliDecompressSync(a.body),bytes)
    for(const takes of ['gzip',undefined]){const b=await get('/middle/'+name,takes);assert.equal(b.headers['content-encoding'],undefined);assert.equal(+b.headers['content-length'],bytes.length);assert.deepEqual(b.body,bytes)}
    for(const bad of ['/middle/0/1_-2.mid','/middle/../server.mjs','/middle/index.json/','/middle/0/9_9.0123456789.mid'])assert.equal((await get(bad)).status,404,bad)
    assert.equal((await get('/tile/0/0')).status,418,'the others\' addresses are left to them')
  })
  await serve(middle(join(dir,'nothing')),async get=>assert.equal((await get('/middle/index.json')).status,204,'none there: the far city as it was, and no fault in the log'))
}))
test('B2154: an older set is used as long as it can be read; the one of this release comes first, and pages opened before still get theirs',()=>temp(async dir=>{
  const [a,b,c,d]=['a','b','c','d'].map(k=>k.repeat(16)),put=(name,o,age)=>{mkdirSync(join(dir,name));set(join(dir,name),o);utimesSync(join(dir,name),new Date(1e12-age),new Date(1e12-age))}
  put(a,{files:{'0/1_1':'aaaaaaaaaa'}},9000);put(b,{files:{'0/1_1':'bbbbbbbbbb'}},1000);put(c,{format:FORMAT+1},0);put(d,{format:OLDEST-1},0);mkdirSync(join(dir,'e'.repeat(16)))
  assert.ok(readable(FORMAT)&&readable(OLDEST)&&!readable(FORMAT+1)&&!readable(OLDEST-1)&&!readable(undefined))
  assert.deepEqual((await sets(dir)).map(s=>s.dir),[join(dir,b),join(dir,a)],'the newest first, none that cannot be read')
  assert.deepEqual((await sets(dir,a)).map(s=>s.dir),[join(dir,a),join(dir,b)])
  await serve(middle(dir,a),async get=>{
    assert.equal(JSON.parse((await get('/middle/index.json')).body).files['0/1_1'],'aaaaaaaaaa')
    for(const h of ['aaaaaaaaaa','bbbbbbbbbb'])assert.equal((await get(`/middle/0/1_1.${h}.mid`,'br')).status,200)
  })
}))
test('B2154: the archive is brought whole or not at all',()=>temp(async dir=>{
  const from=join(dir,'made'),root=join(dir,'data'),file=join(dir,'a.bin');mkdirSync(from);set(from)
  const p={address:'https://example.org/a.bin',...await pack(from,file)},body=readFileSync(file)
  assert.equal(p.size,body.length);assert.equal(p.sha256,createHash('sha256').update(body).digest('hex'));assert.equal(p.format,FORMAT)
  let asked=0
  const answer=(b,status=200)=>async address=>{asked++;assert.equal(address,p.address);return new Response(b,{status})},left=()=>existsSync(root)?readdirSync(root):[]
  const other=Buffer.from(body);other[other.length-1]^=1
  for(const [get,why] of [[answer(body.subarray(0,-1)),/bytes, not/],[answer(Buffer.concat([body,body])),/longer/],[answer(other),/sha256/],[answer('',404),/404/],[async()=>{throw Error('no net')},/no net/]]){
    await assert.rejects(bring(p,root,{get}),why);assert.deepEqual(left(),[],'nothing stays')
  }
  for(const bad of [{address:'http://example.org/a'},{address:''},{sha256:'x'},{size:0},{size:1e12},{format:FORMAT+1}])await assert.rejects(bring({...p,...bad},root,{get:answer(body)}),/middle-pack\.json/)
  asked=0;assert.equal(await bring(p,root,{get:answer(body)}),true);assert.equal(await bring(p,root,{get:answer(body)}),false);assert.equal(asked,1,'once')
  assert.deepEqual(left(),[nameOf(p)])
  await serve(middle(root,nameOf(p)),async get=>assert.deepEqual((await get(`/middle/1/1_-2.${hash}.mid`)).body,bytes))
  // An archive whose sum is right but whose names lead out of its folder.
  const head=Buffer.from(JSON.stringify({format:FORMAT,map:'m',files:[['../../evil.mid.br',4]]})),start=Buffer.alloc(12);start.write('TOUKSMID');start.writeUInt32LE(head.length,8)
  const evil=Buffer.concat([start,head,Buffer.from('evil')])
  await assert.rejects(bring({...p,size:evil.length,sha256:createHash('sha256').update(evil).digest('hex')},root,{get:answer(evil)}),/strange/);assert.deepEqual(left(),[nameOf(p)])
}))
test('B2154: two processes at a release bring the same one side by side',()=>temp(async dir=>{
  const from=join(dir,'made'),root=join(dir,'data'),file=join(dir,'a.bin');mkdirSync(from);set(from)
  const p={address:'https://example.org/a.bin',...await pack(from,file)},get=async()=>{await new Promise(f=>setTimeout(f,20));return new Response(readFileSync(file))}
  const now=Date.now;let k=0;Date.now=()=>now()+k++
  try{assert.deepEqual((await Promise.all([bring(p,root,{get}),bring(p,root,{get})])).sort(),[false,true])}finally{Date.now=now}
  assert.deepEqual(readdirSync(root),[nameOf(p)])
}))
test('B2154: the set before stays, older ones and what a killed process left go',()=>temp(async dir=>{
  const names=['1','2','3'].map(k=>k.repeat(16));names.forEach((n,k)=>{mkdirSync(join(dir,n));utimesSync(join(dir,n),new Date(1e12+k*1e6),new Date(1e12+k*1e6))})
  for(const [n,t] of [['a'.repeat(16)+'.12-34.part',0],['b'.repeat(16)+'.12-34.part',1e12+2e6]]){mkdirSync(join(dir,n));utimesSync(join(dir,n),new Date(t),new Date(t))}
  mkdirSync(join(dir,'something else'))
  await tidy(dir,names[0],1e12+2e6+1000);assert.deepEqual(readdirSync(dir).sort(),[names[0],names[2],'b'.repeat(16)+'.12-34.part','something else'].sort())
}))
test('B2154: it is brought in the background; what goes wrong is said and tried again',async()=>{
  const said=[];let tries=0;const p={sha256:'f'.repeat(64),size:5}
  const awake=setInterval(()=>{},1000) // its own timers keep no process alive
  await new Promise(done=>keep(p,'nowhere',{first:1,again:1,say:(...a)=>{said.push(a);if(a[0]==='info')done()},brought:async()=>{if(++tries<3)throw Error('no net');return true}}))
  clearInterval(awake);assert.equal(tries,3);assert.deepEqual(said.map(a=>a[0]+' '+a[1]),['warn middle-pack','warn middle-pack','info middle-pack']);assert.match(said[0][2].error,/no net/)
  assert.ok(wants({NODE_ENV:'production'})&&wants({MIDDLE_FETCH:'1'})&&!wants({})&&!wants({DEBUG:'1'})&&!wants({NODE_ENV:'production',OFFLINE:'1'}))
})
test('B2154: the files lie beside the databases',()=>{
  assert.equal(middlePath({GRAFFITI_DB:'/var/lib/touks/graffiti.sqlite'}),join('/var/lib/touks','middle'));assert.equal(middlePath({MIDDLE_DIR:'x',GRAFFITI_DB:'y/z'}),'x')
  for(const env of [{},{GRAFFITI_DB:':memory:'}])assert.equal(middlePath(env),'.cache/middle')
  assert.equal(middlePath({GRAFFITI_DB:'d/g.sqlite'},f=>f==='.cache/middle/index.json'),'.cache/middle','made here')
})
test('B2154: middle-pack.json, once there is one, can be brought by this release',async()=>{
  const p=await packOf();if(!p)return
  assert.match(p.address,/^https:\/\/github\.com\//);assert.match(p.sha256,/^[0-9a-f]{64}$/);assert.ok(p.size>1e6&&p.size<1e8);assert.ok(readable(p.format))
})
test('B2154: the map\'s number goes by the files the server answers from',async()=>{
  const all=(await mapFiles()).map(f=>f.split(/[\\/]/).at(-1));for(const f of ['cities.bin','water.json.gz','coast.json.gz','oldtown.json.gz'])assert.ok(all.includes(f),f)
  assert.ok(!all.includes('middle-pack.json'))
  await temp(async dir=>{
    const [a,b]=['a.json','b.bin'].map(f=>join(dir,f)),put=(x,y)=>{writeFileSync(a,x);writeFileSync(b,y)};put('1\n2','1\n2');const one=await mapNumber([a,b]);assert.match(one,/^[0-9a-f]{16}$/)
    put('1\r\n2','1\n2');assert.equal(await mapNumber([a,b]),one,'the ends of a text\'s lines are no change');put('1\n2','1\r\n2');assert.notEqual(await mapNumber([a,b]),one)
    rmSync(b);assert.notEqual(await mapNumber([a,b]),one)
  })
})
