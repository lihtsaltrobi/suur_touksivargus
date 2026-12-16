import http from 'node:http'
import {readFile,readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from './server/ws/wrapper.mjs'
import {data} from './server/geo.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const plugins=(await readdir('public/plugins',{withFileTypes:true})).filter(d=>d.isDirectory() && /^[\w-]+$/.test(d.name)).map(d=>d.name)
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',ttf:'font/ttf',svg:'image/svg+xml'}
const server=http.createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname
    const match=/^\/(tile|photo|atlas|live|houses)\/(-?\d{1,4})\/(-?\d{1,4})$/.exec(path)
    if(match){
      const [,type,i,j]=match
      const value=await data(type,+i,+j)
      if(!value)throw Error()
      res.setHeader('Content-Type',(type==='photo'||type==='atlas')?'image/jpeg':'application/json')
      if((type==='photo'||type==='atlas'))res.setHeader('Cache-Control','public,max-age=86400')
      return res.end((type==='photo'||type==='atlas')?value:JSON.stringify(value))
    }
    if(path==='/plugins')return res.end(JSON.stringify(plugins))
    if(path==='/favicon.ico')return res.writeHead(204).end()
    const file=path==='/'?'/index.html':path
    if(!/^\/[\w./-]+$/.test(file)||file.includes('..'))throw Error()
    res.setHeader('Content-Type',mime[file.split('.').pop()]||'text/plain')
    res.end(await readFile('public'+file))
  }catch{res.writeHead(404).end()}
})
const sockets=new WebSocketServer({server,maxPayload:16384,verifyClient:({origin,req})=>!origin||origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
let serial=0,epoch=0
const peers=new Map(), rooms=new Map()
const send=(s,obj)=>{if(s.readyState===1 && s.bufferedAmount<100000)s.send(JSON.stringify(obj))}
function all(obj){for(const s of peers.keys())send(s,obj)}
function room(key){
  if(!rooms.has(key))rooms.set(key,{rev:0,values:{}})
  return rooms.get(key)
}
sockets.on('connection',s=>{
  const id=++serial
  const p={id,room:'city',x:0,y:0,z:0,a:0,look:0}
  if(!peers.size)epoch=Date.now()
  peers.set(s,p)
  send(s,{id,slot:peers.size-1,epoch,time:Date.now(),rooms:Object.fromEntries(rooms)})
  s.on('message',raw=>{
    let m
    try{m=JSON.parse(raw)}catch{return}
    if(!m || typeof m!=='object')return
    if(m.pos){
      const {room:r,x,y,z,a,look,ride,carry,moving}=m.pos
      if(!['city',...plugins].includes(r)||![x,y,z,a,look].every(n=>Number.isFinite(n)&&Math.abs(n)<500000))return
      Object.assign(p,{room:r,x,y,z,a,look:look&3,ride:['Bolt','Car'].includes(ride)?ride:'',carry:!!carry,moving:!!moving})
    }
    if(m.change && typeof m.change==='object'){
      const state=room(p.room)
      if(state.rev===m.rev && JSON.stringify(m.change).length<12000){
        state.values={...state.values,...m.change}
        state.rev++
        all({key:p.room,state,by:id,seq:m.seq})
      }else send(s,{key:p.room,state,retry:m.seq})
    }
    if(m.event && typeof m.event==="object" && (!m.event.trace||Array.isArray(m.event.trace)&&m.event.trace.length===6&&m.event.trace.every(Number.isFinite)))all({event:m.event,by:id,key:p.room})
  })
  s.on('close',()=>{peers.delete(s);if(!peers.size)rooms.clear()})
})
setInterval(()=>{if(peers.size)all({players:[...peers.values()],time:Date.now()})},66).unref()
server.listen(Number(process.env.PORT||8080),process.env.HOST||'0.0.0.0',()=>console.log('Suur Tõuksivargus • http://localhost:'+server.address().port))