// B1881: the one register of what a player can do for money or as a mission, for the phone's Tööotsad (job-book.js).
// job-list.js registers every entry with its place, its pay (from the job's own rules) and its steps; a module that knows
// how far its work is follows it with track(). Pure: no Three.js and no page, so node tests import it (docs/jobs.md).
//
// An entry: {id, kind, title, line, steps, earns, at, pay, needs, near, hint}
//   kind   'job' (listed), 'game' (a paid game with its marker on the map), 'main' (a main mission) or
//          'side' (never listed before the player has been there)
//   steps  the short sentences of the guidance, in order; the first one leads to the place
//   earns  the reasons of earn() (public/earn.js) and money.earn() (server) this work is paid with
//   at     {x,z,label}, a list of them, or a function giving either; plugin: the marker of public/plugins/<id> instead
//   pay    a text or a function giving one; needs: what one must have
//   near   metres that count as there; there(p): a check of its own (upstairs, say)
//   hint   side only: a vague rumour, shown while it is not found
export const kinds=['job','game','main','side']
const all=new Map(),live=new Map()
export function register(def){
  if(!/^[a-z]{2,20}$/.test(def.id)||all.has(def.id))throw Error('job-registry: bad or double id '+def.id)
  if(!kinds.includes(def.kind)||!def.title||!def.line||!def.steps?.length||!(def.at||def.plugin||def.kind==='main'))throw Error('job-registry: '+def.id+' is not complete')
  all.set(def.id,{near:12,earns:[],...def});return def
}
// How the work itself is going, from the module that runs it (all optional):
//   at()    the nearest place now, null when there is none; else the entry's own at
//   step()  {i, at, text, move}: which step it is, where to (null: the work shows its own way), a text in place of the
//           step's; move: at is a thing that moves. null: the work is over or was given up
//   note()  why it cannot be begun right now, or ''
//   start() when it is picked, false refuses; stop() when it is cancelled in the book; tick() twice a second while on
export const track=(id,o)=>{live.set(id,o)}
export const tracker=id=>live.get(id)||{}
export const jobs=()=>[...all.values()]
export const job=id=>all.get(id)||null

// Reasons of an earning that are not work to go to: why each is not in the book. tests/job-book.test.mjs fails for a reason
// that is neither here nor in an entry's earns.
export const exempt={
  mission:'the missions of the main story stand in the phone\'s Lugu, never beside the jobs or ranked by pay', // B2011
  rap:'a few euros for a turn on the stage of the rap battle, once a show (B1654)',
  game:'an untagged change',server:'the friends of an MP have their own app',
  care:'a chance meeting on the street',favour:'a chance meeting on the street',event:'a chance street event',gang:'a chance clash on the road',hitch:'a chance hitchhiker',
  finns:'a chance meeting by the harbour',seaboss:'an event everyone is told about when it starts',canvass:'found on the street: the bus moves about',
  clip:'others\' likes and views of one\'s clip, the app Vilks tells of it',
  business:'one\'s own firm has its own app, Äri (B2086)',
  deal:'a deal of the bank, chosen in the app Pank (B2317)',
  kaup:'goods sold to the city on the market of goods, in the same app (B2255)',kaubamuuk:'the same, to other players',
  project:'what a part of a shared project earned, in the same app (B2090)',
  crewday:'the held districts, to the till of a gang',crewjob:'started in the gang\'s hideout, the app Jõuk tells of it',
  burglary:'a crime, not a job',rob:'a crime, not a job',police:'what an officer drops',pickup:'things lying about',gift:'a present from a player',santa:'a present from Santa',exam:'a prize paid once in a life',benefit:'a visit to the Töötukassa',
  casino:'the player\'s own stakes, changed back at the cashier (casino-rules.js)','casino-mates':'the same',insurance:'has its own app',bourse:'interest on the Börs\'s bonds, has its own app',dividend:'has its own app'
}

export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function nearest(list,q){
  let best=null,d=Infinity
  for(const o of Array.isArray(list)?list:[list])if(o&&gap(o,q)<d){d=gap(o,q);best=o}
  return best
}
// Where an entry is from q now, or null. place(plugin id): the marker of a game.
export function placeOf(def,q,place=()=>null){
  const t=tracker(def.id)
  if(t.at)return t.at(q)
  if(def.plugin)return place(def.plugin)
  return nearest(typeof def.at==='function'?def.at(q):def.at,q)
}
export const payOf=def=>typeof def.pay==='function'?def.pay():def.pay||''
export const range=(a,b=a)=>a===b?'€'+a:'€'+a+'–€'+b
// The book's rows for a player at q: {def, at, d, pay, note}, by distance only. Work with no place now is left out, and
// a side mission is there only once it was found.
export function rows(q,{found=[],place,which=['job','game']}={}){
  return jobs().filter(j=>which.includes(j.kind)&&(j.kind!=='side'||found.includes(j.id))).map(def=>{
    const at=placeOf(def,q,place)
    return at&&{def,at,d:gap(at,q),pay:payOf(def),note:tracker(def.id).note?.()||''}
  }).filter(Boolean).sort((a,b)=>a.d-b.d)
}
// The side missions the player has just come upon.
export const discovered=(p,found=[])=>jobs().filter(j=>j.kind==='side'&&!found.includes(j.id)&&(j.there?j.there(p):gap(nearest(typeof j.at==='function'?j.at(p):j.at,p),p)<j.near)).map(j=>j.id)
// One rumour at most, of the nearest side mission not found yet that has one. Never its name or its place.
export function rumour(q,found=[]){
  const left=jobs().filter(j=>j.kind==='side'&&j.hint&&!found.includes(j.id)).map(j=>({hint:j.hint,d:gap(nearest(typeof j.at==='function'?j.at(q):j.at,q),q)}))
  return left.sort((a,b)=>a.d-b.d)[0]?.hint||''
}
// The first work for a new player: simple, near and possible now; null when nothing is.
export const first=(q,most=1500)=>rows(q,{which:['job']}).find(r=>r.def.simple&&!r.note&&r.d<=most)||null

// Without a tracker of its own a job leads to its place: the first step until there, then the second.
export function plain(def,q,at,was=0){
  const there=!!at&&gap(at,q)<(was?def.near*4:def.near)
  return there&&def.steps.length>1?{i:1,at:null}:{i:0,at}
}

// ---- What is kept per player (progress key 'tooraamat'): the side missions found and whether the first offer was made.
export const fresh=()=>({found:[],offered:false})
export function revive(s){
  if(!s||typeof s!=='object')return fresh()
  const found=Array.isArray(s.found)?[...new Set(s.found.filter(k=>typeof k==='string'&&/^[a-z]{2,20}$/.test(k)))].slice(0,60):[]
  return {found,offered:s.offered===true}
}

// ---- The way to a step. One decision at a time: what to do with the map's destination (trip.js) for a target.
// s: {mine: our destination or null, goal: the one on the map now, muted: the player took ours off for this step}
// Returns 'set', 'keep', 'clear', 'yield' (the player's own is there), 'mute', 'arrived' or 'none'.
export function lead({mine=null,goal=null,muted=false,at=null,d=Infinity,close=30}){
  if(mine&&goal===mine)return !at?'clear':gap(mine,at)>25?'set':'keep'
  if(mine&&goal)return 'yield'
  if(mine)return d<45?'arrived':'mute'
  if(goal)return 'none'
  return at&&!muted&&d>close?'set':'none'
}
