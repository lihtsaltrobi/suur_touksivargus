// B1479: the job at Industry62. Everyone starts on the payroll; the desk tickets and the courier run from the office
// need it. Taking the boss's car (bosscar.js) loses it, and after a while one applies again at an office computer.
// Kept per player name in this browser like the other boards, as the pay itself is the client's stats.money.
import * as named from './name-store.js'
import {p} from './game.js'
import {fresh,revive,employed,fire,left,rehire} from './bosscar-rules.js'

const store='tookoht'
let state=fresh(),owner
function load(){const name=p.name||'';if(owner!==name||named.stale(store)){owner=name;state=named.load(store,name,revive,fresh)}return state}
const save=()=>named.save(store,owner,state)
export const onJob=()=>employed(load())
export const job=()=>({...load(),left:left(state,Date.now())})
// true the first time (the toast says so), false when already fired.
export function sack(){
  const was=load(),now=Date.now()
  state=fire(was,now);save()
  return state!==was
}
const minutes=ms=>Math.max(1,Math.ceil(ms/60e3))
// No hud.js here: jobs.js is loaded by node tests. The office computers: gate(ui,toast,go) runs go when on the job, otherwise offers the application.
export function gate(ui,toast,go){
  if(onJob())return go()
  const wait=left(state,Date.now())
  if(wait)return toast('Sind on vallandatud · ülemus võtab avalduse vastu '+minutes(wait)+' min pärast')
  ui.choose('Industry62 · töökuulutus','Ülemus on maha rahunenud. Kandideerid uuesti programmeerijaks?',
    [['Kandideeri',()=>{state=rehire(state,Date.now());save();toast('Oled jälle Industry62 palgal');go()}],['Hiljem',()=>{}]])
}
// The courier run starts at the office too.
export function courierBlocked(toast){
  if(onJob())return false
  toast('Sind on Industry62-st vallandatud · kulleritööd ei saa');return true
}
