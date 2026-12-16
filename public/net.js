export function connect(player,event,onContact,notice){
  let socket,next=0,offset=0
  const queue=new Map()
  const net={id:0,tags:[],players:[],rooms:{},online:false,
    now:()=>Date.now()+offset,
    get state(){return net.rooms[player.room]?.values||{}},
    send(data){if(socket.readyState===1)socket.send(JSON.stringify(data))},
    update(){net.send({pos:player})},
    change(change,ok,fail){
      const seq=++next
      if(!net.online)return fail?.()
      queue.set(seq,{ok,fail})
      net.send({rev:net.rooms[player.room]?.rev||0,change,seq})
    },
    emit(data){net.send({event:data})},
    // A phone message goes to one player only; phone.js sets onDirect.
    direct(to,text){net.send({dm:{to,text}})}
  }
  function open(){
    socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)
    socket.onclose=()=>{
      net.online=false;net.players=[];net.air?.({reset:true})
      for(const q of queue.values())q.fail?.()
      queue.clear();setTimeout(open,1200)
    }
    socket.onmessage=({data})=>{
      const m=JSON.parse(data)
      if(m.time)offset=m.time-Date.now()
      if(m.id){if(!net.id&&m.slot&&net.spread!==false){
        const offset=(m.slot%4)*1.45
        player.x+=offset;player.z-=offset
      }
      net.id=m.id;net.epoch=m.epoch;net.online=true;net.rooms=m.rooms;net.update()}
      if(m.players){
        net.players=m.players
        const me=m.players.find(q=>q.id===net.id)
        player.chill=!!me?.chill
        player.changing=me?.changing||0
      }
      if(player.room==='city'){
        if(m.pop)event({pop:m.pop},null)
        if(m.tumble&&!player.chill&&!player.ride&&!player.seat)player.fall=net.now()
      }
      if(m.air)net.air?.(m.air)
      if(m.tags)net.tags=m.tags
      if(m.sprayResult)notice(m.sprayResult)
      if(m.apartment)net.apartment=m.apartment
      if(m.state){
        net.rooms[m.key]=m.state
        if(m.retry||m.by===net.id){
          const seq=m.retry||m.seq,q=queue.get(seq)
          queue.delete(seq)
          if(m.key===player.room)(m.retry?q?.fail:q?.ok)?.()
        }
      }
      if(m.dm||m.dmFail!=null)net.onDirect?.(m)
      if(m.contact&&player.room==='city')onContact?.(m.contact)
      if(m.strike&&player.room==='city')net.onStrike?.(m.strike)
      if(m.event&&m.key===player.room&&m.by!==net.id)event(m.event,m.by)
    }
  }
  open();setInterval(net.update,60);return net
}