const ready=s=>s.readyState===1&&s.bufferedAmount<100000

export function send(s,obj){
  if(ready(s))s.send(JSON.stringify(obj))
}

// B1426: a snapshot is identical for everyone. Encode it once, only if
// someone can receive it. Never reuse the text beyond this broadcast.
export function broadcast(sockets,obj){
  let text
  for(const s of sockets)if(ready(s)){
    text??=JSON.stringify(obj)
    s.send(text)
  }
}
