// B1621: the version of what the browser and the server say to each other over the socket. Both import this file,
// so a release always agrees with itself; a tab opened before an update still runs the old copy.
// Bump PROTOCOL when a message's meaning changes so that the other side's older code would do something wrong with
// it (a field renamed or reused, a unit or a rule changed). Adding a new field or message both sides may ignore
// needs no bump (docs/contributing.md).
export const PROTOCOL=1

// Server side: may a socket that said ?proto=<text> in its address stay? A tab from before B1621 says nothing and
// speaks protocol 1, so it is let in until a bump makes that unsafe too (then LEGACY becomes false). A known older
// number is told bye:'update' and reloads itself; a newer one (a tab that loaded the next release before this
// server stopped) is let in and goes away again on its own (net.js).
export const LEGACY=true
export function admits(text,mine=PROTOCOL,legacy=LEGACY){
  if(text==null||text==='')return legacy
  const n=Number(text)
  if(!Number.isSafeInteger(n)||n<0)return legacy
  return n>=mine
}
// The ?proto query of a socket request's URL, or null.
export const asked=url=>new URLSearchParams(String(url||'').split('?')[1]||'').get('proto')

// Browser side: what to do with the server's number from its first message ({id}, missing before B1621 = 0) or
// from a bye: 'ok', 'reload' (the server is newer: this tab runs old code) or 'wait' (the server is older: a deploy
// is still swapping, come back in a moment and do not send anything it may misread).
export function verdict(theirs,mine=PROTOCOL){
  const n=Number.isSafeInteger(theirs)&&theirs>=0?theirs:0
  return n>mine?'reload':n<mine?'wait':'ok'
}

// The reload guard: one automatic reload per server version a minute. last is what the previous reload stored
// ({to,at} or null); the answer is whether this one may go. A page that comes back still old after reloading for
// the same version does not reload again and asks the player to (updates.js).
export const GUARD=60e3
export function mayReload(last,to,now=Date.now()){
  if(!last||typeof last!=='object')return true
  return !(last.to===to&&Number.isFinite(last.at)&&now-last.at>=0&&now-last.at<GUARD)
}
// How many waits for an older server before the tab reloads anyway: after a rollback the server stays older, and its
// own (older) page is then the one that fits. The waits take 1–2 minutes together (reconnect-rules.js).
export const PATIENCE=6
