// B1985: which faults a page tells the server about, and what of them (fault-report.js; the server's side is
// server/page-faults.mjs, which trusts none of it).
export const most=5,sends=3,wait=5000
// Not faults of the code: the network, a browser that refuses a sound or the mouse, a layout note, a foreign script.
const names=new Set(['AbortError','TimeoutError','NotAllowedError','NetworkError'])
const noise=/^(Script error|ResizeObserver loop|Failed to fetch$|Load failed$|NetworkError|network$|http \d+$|The operation was aborted|signal (is|timed) )/i
export const minds=(name,message)=>!!message&&!names.has(name)&&!noise.test(message)

// The first place of ours in a stack, in the forms of Chrome, Firefox and Safari: {file,line,col}, the file without the
// version's folder. Null when no line of the stack is ours (a browser extension).
export function place(stack,origin){
  for(const m of String(stack||'').matchAll(/(https?:\/\/[^\s()]+?):(\d+):(\d+)/g)){
    const file=ours(m[1],origin);if(file)return {file,line:+m[2],col:+m[3]}
  }
  return null
}
export function ours(url,origin){
  if(!String(url).startsWith(origin+'/'))return null
  const file=url.slice(origin.length).replace(/[?#].*/,'').replace(/^\/build\/[\w.-]+\//,'/').slice(1)
  return /\.m?js$/.test(file)?file:null
}
// tile-guard.js names the part of the tile that broke in the line it writes.
export const partOf=line=>/^tile part "([^"]{1,60})"/.exec(line)?.[1]

// The faults of one visit: add() tells whether there is something to send, take() gives what has not been sent yet.
export function book(){
  const rows=new Map();let sent=0
  return {
    add(f){
      const key=f.message+'|'+f.file+'|'+f.line+'|'+(f.part||''),r=rows.get(key)
      if(r){r.count=Math.min(9999,r.count+1);return false}
      if(rows.size>=most)return false
      rows.set(key,{...f,count:1,told:0});return true
    },
    take(){
      const out=[];if(sent>=sends)return out
      for(const r of rows.values())if(r.count>r.told){const {told,...f}=r;out.push({...f,message:f.message.slice(0,300),count:r.count-told});r.told=r.count}
      if(out.length)sent++
      return out
    },
  }
}
