// B1371: one 'message' listener per socket keeps every message, so none is lost when the vendored ws
// delivers several frames in one tick (a reply together with a 66 ms `players` broadcast). A loop of
// once(socket,'message') catches only the first of them.
import {once} from 'node:events'

export function inbox(socket){
  const queue=[],waiting=new Set()
  socket.on('message',raw=>{
    const m=JSON.parse(raw)
    for(const w of waiting)if(w.pred(m)){waiting.delete(w);clearTimeout(w.timer);w.resolve(m);return}
    queue.push(m)
  })
  // Resolves with the first queued or later message matching pred and takes it out of the queue;
  // the messages skipped before it stay queued for later calls.
  // B1832: 15 s, as a full npm test with a dozen server tests at once can keep a reply waiting for seconds.
  const next=(pred=()=>true,ms=15000)=>{
    const i=queue.findIndex(pred)
    if(i>=0)return Promise.resolve(queue.splice(i,1)[0])
    return new Promise((resolve,reject)=>{
      const w={pred,resolve,timer:setTimeout(()=>{waiting.delete(w);reject(new Error('no matching message within '+ms+' ms'))},ms)}
      waiting.add(w)
    })
  }
  return {queue,next}
}

// B2185: waits until the server has none of these players any more, seen in the list it sends everyone (socket: one who
// stays, listened to by box). It lists no one whose socket's close it has dealt with, and what it keeps of them it writes in that
// same go. A fixed 300 ms before the server was killed was too short on a busy machine.
export const left=(box,ids)=>{box.queue.length=0;return box.next(m=>m.players&&!m.players.some(q=>ids.includes(q.id)))}

// The port from the server's stdout, read until the "localhost:<port>" line has arrived. B1832: a server is up in
// about 1.5 s alone, but npm test starts a dozen at once on a busy machine, and 10 s was sometimes too short.
export async function serverPort(server,ms=30000){
  let out=''
  const timer=setTimeout(()=>server.stdout.destroy(new Error('no port within '+ms+' ms')),ms)
  try{
    for(;;){
      out+=String((await once(server.stdout,'data'))[0])
      const m=out.match(/localhost:(\d+)/)
      if(m)return m[1]
    }
  }finally{clearTimeout(timer)}
}

// B1832: waits until the server's log (read() gives it as it grows) has a line matching re, then asserts it. A fixed
// 100 ms sleep before the check failed whenever a busy machine wrote the line later.
export async function logged(read,re,ms=15000){
  const end=Date.now()+ms
  while(!re.test(read())&&Date.now()<end)await new Promise(r=>setTimeout(r,25))
  if(!re.test(read()))throw new Error('no log line '+re+' within '+ms+' ms')
}
