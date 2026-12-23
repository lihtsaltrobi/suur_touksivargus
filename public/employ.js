// B1479: the job at Industry62. Everyone starts on the payroll; the desk tickets and the courier run from the office
// need it. Taking the boss's car (bosscar.js) loses it, and after a while one applies again at an office computer.
// B1698: the server keeps who works where (server/tookassa.mjs; tookassa.js hands over what it says with served()), and
// the health insurance with it. Without its word (offline, an older server) the copy kept here goes on as before: per
// player name in this browser like the other boards, which is also what the server's first record is made from.
import * as named from './name-store.js'
import {p} from './game.js'
import {fresh,revive,employed,fire,left,rehire} from './bosscar-rules.js'
import {home} from './tookassa-rules.js'

const store='tookoht',kept='ravikindlustus'
let state=fresh(),owner,live=null,until=0,link=null,waiting=null
function load(){const name=p.name||'';if(owner!==name||named.stale(store)){owner=name;state=named.load(store,name,revive,fresh)}return state}
const save=()=>named.save(store,owner,state)
export const bindJob=l=>{link=l} // {online(), send(o)}
// The server's word: its view (tookassa-rules.js). The copy here follows it.
export function served(v){
  live=v;until=Date.now()+v.wait
  try{sessionStorage.setItem(kept,v.cover)}catch{}
  const at=v.job===home,was=load()
  if(employed(was)!==at){state=at?{...was,fired:0}:fire(was,Date.now());save()}
  if(waiting&&at){const go=waiting;waiting=null;go()}
}
export const refused=()=>{waiting=null}
export const onJob=()=>live?live.job===home:employed(load())
// Why the ambulance is free: 'job', 'reg' (registered as unemployed) or ''.
// Before the server's word (a reload while down respawns at once, resume.js) what this tab last heard.
export function insurance(){
  if(live)return live.cover
  let c=null;try{c=sessionStorage.getItem(kept)}catch{}
  return c??(employed(load())?'job':'')
}
export const job=()=>({...load(),left:wait()})
const wait=()=>live?Math.max(0,until-Date.now()):left(load(),Date.now())
// true the first time (the toast says so), false when already fired.
export function sack(){
  if(!onJob())return false
  state=fire(load(),Date.now());save()
  if(live){live={...live,job:'',cover:''};link?.send({tookassa:{car:true}})} // its answer brings the rest
  return true
}
const minutes=ms=>Math.max(1,Math.ceil(ms/60e3))
// No hud.js here: jobs.js is loaded by node tests. The office computers: gate(ui,toast,go) runs go when on the job, otherwise offers the application.
export function gate(ui,toast,go){
  if(onJob())return go()
  const ms=wait()
  if(ms)return toast('Sind on vallandatud · ülemus võtab avalduse vastu '+minutes(ms)+' min pärast')
  ui.choose('Industry62 · töökuulutus','Ülemus on maha rahunenud. Kandideerid uuesti programmeerijaks?',
    [['Kandideeri',()=>{
      if(live){
        if(!link?.online())return toast('Levi pole')
        waiting=()=>{toast('Oled jälle Industry62 palgal');go()};link.send({tookassa:{apply:true}});return
      }
      state=rehire(load(),Date.now());save();toast('Oled jälle Industry62 palgal');go()
    }],['Hiljem',()=>{}]])
}
// The courier run starts at the office too.
export function courierBlocked(toast){
  if(onJob())return false
  toast('Sa ei tööta praegu Industry62-s · kulleritööd ei saa');return true
}
