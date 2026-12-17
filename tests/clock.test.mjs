import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {cityMinutes,clockText,daylightAt,dayMs,cityEpoch} from '../public/clock.js'

const hour=dayMs/24

test('city clock starts at noon and wraps after 45 real minutes',()=>{
  const epoch=1740000000000
  assert.equal(clockText(cityMinutes(epoch,epoch)), '12:00')
  for(const [ms,time,light] of [[0,'12:00',1],[9*hour,'21:00',.5],[12*hour-1,'23:59',0],
    [12*hour,'00:00',0],[17*hour,'05:00',.5],[20*hour,'08:00',1],[24*hour,'12:00',1],[dayMs*10+hour/60,'12:01',1]]){
    const minutes=cityMinutes(epoch+ms,epoch)
    assert.equal(clockText(minutes),time)
    assert.equal(daylightAt(minutes),light)
  }
})

test('the night from dusk to dawn is a quarter of the day',()=>{
  let dark=0
  for(let minutes=0;minutes<1440;minutes++)if(daylightAt(minutes+.5)===0)dark++
  assert.equal(dark,360)
})

test('dawn and dusk fade continuously over two city hours each',()=>{
  for(const [start,sign] of [[8*hour,-1],[16*hour,1]]){
    const light=ms=>daylightAt(cityMinutes(start+ms,0))
    assert.equal(light(0),sign===1?0:1)
    assert.equal(light(2*hour),sign===1?1:0)
    for(let ms=1000;ms<=2*hour;ms+=1000){
      const step=sign*(light(ms)-light(ms-1000))
      assert.ok(step>0 && step<.02)
    }
  }
})
// B1085: the clock used to restart at noon whenever a server started or the last player left.
test('two servers started at different times hand out the same city clock',{timeout:20000},async t=>{
  const welcome=async()=>{
    const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
    t.after(()=>server.kill())
    const port=String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
    const socket=new WebSocket('ws://127.0.0.1:'+port);t.after(()=>socket.terminate())
    const m=JSON.parse((await once(socket,'message'))[0])
    socket.terminate();server.kill()
    return m
  }
  const a=await welcome()
  await new Promise(r=>setTimeout(r,300))
  const b=await welcome()
  assert.equal(a.epoch,cityEpoch);assert.equal(b.epoch,cityEpoch)
  // The city time from each welcome agrees with the real time that passed between them.
  const gap=cityMinutes(b.time,b.epoch)-cityMinutes(a.time,a.epoch)
  assert.ok(Math.abs((gap+1440)%1440-(b.time-a.time)*1440/dayMs)<1e-6)
})

test('the city clock runs on without a jump from a fixed origin',()=>{
  const t=Date.UTC(2026,11,17,15,0)
  assert.equal(cityMinutes(t),cityMinutes(t,cityEpoch))
  const step=cityMinutes(t+1000)-cityMinutes(t)
  assert.ok(Math.abs(step-1440/dayMs*1000)<1e-6||step<0)
})
