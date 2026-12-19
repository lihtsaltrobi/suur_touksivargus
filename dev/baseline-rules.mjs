// The pure parts of dev/baseline.mjs (the shared "before" server) for node tests: whether a process is the baseline
// server we started, whether the running one can be reused, and when a lock is stale.
const norm=s=>String(s||'').replace(/\\/g,'/').replace(/\/+/g,'/').toLowerCase()

// A command line is the baseline server when it runs node on server.mjs inside the baseline worktree, nothing else.
// The path is matched whole (quoted or not), so C:/x/_baseline2/server.mjs or another worktree does not count.
export function isBaselineServer(cmdline,dir){
  const c=norm(cmdline),d=norm(dir).replace(/\/$/,'')
  if(!c||!d)return false
  const script=d+'/server.mjs'
  const at=c.indexOf(script)
  if(at<0)return false
  const before=c[at-1],after=c[at+script.length]
  if(before!==undefined&&before!==' '&&before!=='"'&&before!=="'")return false
  if(after!==undefined&&after!==' '&&after!=='"'&&after!=="'")return false
  return /(^|[\s"/])node(\.exe)?["\s]/.test(c.slice(0,at)+' ')
}
// What ensure has to do, from the recorded state, the wanted commit and mode, and what was checked:
// alive (the pid runs and its command line is the baseline server) and healthy (/healthz answers).
export function plan(state,{sha,offline},{alive,healthy,portBusy}){
  if(state&&alive&&healthy&&state.sha===sha&&!!state.offline===!!offline)return 'reuse'
  if(state&&alive)return 'restart'
  if(portBusy)return 'blocked' // something else answers on the port: never ours to stop
  return 'start'
}
// A lock left by a crashed run: older than maxMs, or its holder is gone.
export function staleLock(lock,now,holderAlive,maxMs=10*60*1000){
  if(!lock||!Number.isFinite(lock.at))return true
  return now-lock.at>maxMs||!holderAlive
}
