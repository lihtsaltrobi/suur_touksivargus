// B2008: one player on several devices. Rules for the page and the server: the code one device shows and the other
// opens or types, the names of devices, and what of this browser belongs to the player (set aside when the device takes
// over another player, put back on the way back) and what to the device (left alone).
export const LIFE=5*60e3 // a code lives this long
export const LENGTH=8
// Without 0 O 1 I L: 31 signs, so 31^8 = 8.5e11 codes.
export const signs='23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export const devices=['Arvuti','Telefon','Tahvel','Xbox','PlayStation','Teler']
export const deviceOf=name=>devices.includes(name)?name:'Seade'
export function deviceName(ua='',touch=0){
  if(/Xbox/i.test(ua))return 'Xbox'
  if(/PlayStation/i.test(ua))return 'PlayStation'
  if(/SmartTV|SMART-TV|Tizen|Web0S|TV;/i.test(ua))return 'Teler'
  if(/iPad|Tablet/i.test(ua)||/Macintosh/.test(ua)&&touch>1||/Android/.test(ua)&&!/Mobile/.test(ua))return 'Tahvel'
  if(/iPhone|iPod|Android|Mobile/i.test(ua))return 'Telefon'
  return 'Arvuti'
}
// What was typed, or the code of a link: capitals, no spaces or dashes. '' when it cannot be a code.
export function cleanCode(text){
  const t=String(text??'').toUpperCase().replace(/[\s\-–—]/g,'')
  return t.length===LENGTH&&[...t].every(c=>signs.includes(c))?t:''
}
export const shown=code=>code.slice(0,4)+'-'+code.slice(4)
// The code stays behind the #, which a browser never sends to a server, so it is in no access log.
export const linkOf=(origin,code)=>origin+'/#seo='+code
export const codeIn=hash=>cleanCode(/^#seo=([\w-]{1,20})$/.exec(hash||'')?.[1])

// The browser's own storage. What is listed here is a setting of the device; everything else is the player's.
const settings=new Set(['aa','aids','alerts','alerts.seen','ao','assist','bloom','cameraView','canvasAA','chatsHeard','deadZone','firstPerson','gearbox',
  'gpuBudget','graphics','groundPhoto','halves','hitfx','invertY','joinTab','keyScheme','levelHorizon','lockon','lookSpeed','malu-proov','minimap',
  'music','musicVolume','nearShadow','news.seen','newsHeard','renderer','season','shaderChecks','shake','sharpness','sharpnessDrawn','shoulder',
  'sound','speedBlur','talkFocus','toneMap','tutorial','umbrellaHint','viewZoom','wheelDevice','who'])
export const TOKEN='playerToken',ASIDE='playerAside',SWITCH='playerSwitch',OFF='resumeOff',NOTE='linkNote'
export const ofPlayer=key=>!settings.has(key)&&key!==ASIDE&&key!==SWITCH
const json=t=>{try{return JSON.parse(t)}catch{return null}}
const playerKeys=store=>Array.from({length:store.length},(_,i)=>store.key(i)).filter(ofPlayer)
// The player put aside here, {name, keys}, or null.
export function aside(store){
  const a=json(store.getItem(ASIDE))
  return a&&typeof a==='object'&&a.keys&&typeof a.keys==='object'&&!a.pending?a:null
}
// Copies this device's player aside before its place is taken; throws when the browser cannot keep it. pending: until
// the switch has happened (settle), so one that failed leaves nothing behind.
export function putAside(store){
  const keys=Object.fromEntries(playerKeys(store).map(k=>[k,store.getItem(k)]))
  const text=JSON.stringify({pending:true,name:keys.name||'',keys})
  store.setItem(ASIDE,text)
  if(store.getItem(ASIDE)!==text)throw Error('storage')
}
export const forgetAside=store=>{if(!aside(store))store.removeItem(ASIDE)}
// Run at the start of a page, before the game reads anything (link-boot.js): makes the switch that was asked for.
// Doing it here and not on the old page means that the old game cannot write its last things over the new player.
// Returns what happened: 'to', 'back', 'gone' or null.
export function settle(store,session){
  if(session.getItem(OFF)){session.removeItem(OFF);session.removeItem('resume')}
  const o=json(store.getItem(SWITCH)),a=json(store.getItem(ASIDE))
  if(!o){if(a?.pending)store.removeItem(ASIDE);return null}
  session.removeItem('resume')
  if(o.to?.token){
    if(a?.pending){delete a.pending;store.setItem(ASIDE,JSON.stringify(a))}
    for(const k of playerKeys(store))store.removeItem(k)
    store.setItem(TOKEN,o.to.token)
    if(o.to.name)store.setItem('name',o.to.name)
    if(Number.isInteger(o.to.look))store.setItem('look',String(o.to.look))
    if(o.to.profile)store.setItem('appearance',JSON.stringify(o.to.profile))
    store.removeItem(SWITCH)
    return 'to'
  }
  const was=store.getItem('name')||''
  for(const k of playerKeys(store))store.removeItem(k)
  if(a?.keys)for(const [k,v] of Object.entries(a.keys))if(typeof v==='string'&&ofPlayer(k))store.setItem(k,v)
  store.removeItem(ASIDE);store.removeItem(SWITCH)
  if(o.gone)session.setItem(NOTE,JSON.stringify({was,now:a?.name||''}))
  return o.gone?'gone':'back'
}
