// B1622 (B917b, docs/architecture-review.md step 3): the progress the server keeps per player identity (B1368) in its
// progress table (server/progress.mjs), shared by the server (checks every value) and the page (progress.js). Only
// these keys are taken; each value is cleaned by the same rule the game reads it back with, and a key's clean JSON
// may be at most keyCap characters, all of an identity's together totalCap. Before B1622 each lived in this
// browser's localStorage under the player's name, in one of two forms that the page still writes as its offline
// copy, and from which a browser's old progress moves to its identity once:
//   entry  localStorage[key] is {[name]: value} (name-store.js and the four modules like it)
//   own    localStorage[at(name)] is one text per name, read with parse and written with format
// What stays per browser (settings, the camera, sound, hints, the start choice, the identity tokens) is not here.
import {revive as canvass} from './canvass-rules.js'
import {revive as cider} from './cider-rules.js'
import {revive as cotton} from './cotton-rules.js'
import {revive as bosscar} from './bosscar-rules.js'
import {revive as enn} from './enn-rules.js'
import {revive as garden} from './garden-rules.js'
import {revive as kutse} from './kutse-rules.js'
import {revive as secret} from './secret-rules.js'
import {revive as curios} from './raeapteek-rules.js'
import {revive as smuggle} from './smuggle-rules.js'
import {revive as horseThief} from './horse-thief-rules.js'
import {revive as vargamae} from './vargamae-rules.js'
import {clean as hikes} from './hike-rules.js'
import {revive as vabaohu} from './vabaohu-rules.js'
import {revive as zurr} from './zurr-rules.js'
import {reviveSights as sights} from './ferry-life-rules.js'
import {revive as varbola} from './varbola-court-rules.js'
import {revive as vosu} from './vosu-rules.js'
import {revive as work} from './work-rules.js'
import {revive as book,saved} from './stats-rules.js'
import {revive as jobBook} from './job-registry.js'
import {revive as tried} from './tried-rules.js'
import {revive as pantry} from './bake-rules.js'
import {validPet} from './pet-rules.js'
import {kits} from './appearance.js'
import {reviveDeed,reviveGrove,key as plotKey} from './build-rules.js'
import {readSave} from './skoorike-rules.js'
import {revive as exam} from './exam-rules.js'
import {revive as codriver} from './codriver-rules.js'
import {readHeld} from './plugins/touksiliit/rules.js'

export const keyCap=8192,totalCap=65536
const lower=n=>String(n||'').trim().toLowerCase()
const count=(v,most)=>Number.isSafeInteger(v)&&v>=0&&v<=most?v:undefined
const amount=(v,most)=>Number.isFinite(v)&&v>=0&&v<=most?v:undefined
const json=s=>{try{return JSON.parse(s)}catch{return undefined}}
const entry=clean=>({form:'entry',clean})
const own=(prefix,clean,{exact=false,parse=json,format=JSON.stringify}={})=>({form:'own',at:name=>prefix+(exact?String(name||''):lower(name)),clean,parse,format})
// A rule with a clock caps a running timer at now plus one turn; the server has no game clock of the page, so it
// passes Infinity (no cap) and the page caps it again when it reads the value back.
export const progressKeys={
  'libe-angerjas':entry(v=>canvass(v)),
  siider:entry(v=>cider(v,Infinity)),
  varud:entry(v=>cotton(v)),
  tookoht:entry(v=>bosscar(v)),
  taara:entry(v=>enn(v)),
  aed:entry(v=>garden(v)),
  kutse:entry(v=>kutse(v,Infinity)),
  saladus:entry(v=>secret(v)),
  kogud:entry(v=>curios(v)),
  merevaated:entry(v=>sights(v)), // B2421: what one has seen from the ferries
  salavedu:entry(v=>smuggle(v)),
  hobusevaras:entry(v=>horseThief(v)), // B1800
  vargamae:entry(v=>vargamae(v)), // B1801
  vabaohu:entry(v=>vabaohu(v)), // B1802
  rajad:entry(v=>hikes(v)), // B2321
  zurr:entry(v=>zurr(v)), // B1781
  varbola:entry(v=>varbola(v)),
  vosu:entry(v=>vosu(v)),
  tood:entry(v=>work(v)),
  tooraamat:entry(v=>jobBook(v)),
  proovitud:entry(v=>tried(v)), // B2457
  tulemused:entry(v=>saved(book(v))),
  sahver:entry(v=>pantry(v)),
  pets:entry((v,now)=>v===null?null:validPet(v,new Date(now))||undefined),
  gym:entry(v=>v&&typeof v==='object'&&count(v.n,1e6)!==undefined&&count(v.kit,kits.length-1)!==undefined?{n:v.n,kit:v.kit,keep:v.keep===true}:undefined),
  kaardilugeja:entry(v=>codriver(v)), // B1953
  eksam:entry(v=>exam(v)), // B1946
  kala:own('kala:',v=>amount(v,1000),{parse:s=>+s||0,format:String}),
  schoolSprint:own('schoolSprint:',v=>v===true||undefined,{parse:s=>s==='1'||undefined,format:()=>'1'}),
  laulupidu:own('laulupidu:',v=>count(v,1e6),{parse:s=>Math.max(0,Math.floor(+s||0)),format:String}),
  tehvandi:own('tehvandi.best.',v=>amount(v,1e6),{exact:true,parse:s=>Number(s)||0,format:String}),
  touksiliit:own('touksiliit.load.',v=>readHeld(JSON.stringify(v)),{exact:true,parse:readHeld}),
  apartment:own('apartment:',v=>v===true||undefined,{parse:s=>s==='1'||undefined,format:()=>'1'}),
  skoorike:own('skoorike:',v=>readSave(JSON.stringify(v)),{exact:true,parse:readSave}),
  ehitus:own('ehitus:',v=>v===null?null:reviveDeed(v)||undefined,{parse:s=>reviveDeed(json(s))}),
  metsatukk:own('metsatukk:',v=>reviveGrove(v),{parse:s=>reviveGrove(json(s))})
}
// build.js names its two keys with the plots' own name key; it is the same lower-cased, trimmed name.
if(plotKey(' A ')!=='a')throw Error('progress-rules: build-rules key changed')

export const knownKey=k=>typeof k==='string'&&Object.hasOwn(progressKeys,k)
// The clean value as JSON text, or undefined when the key is unknown, the value is not what the game keeps or too big.
export function cleanText(key,value,now=Date.now()){
  if(!knownKey(key)||value===undefined)return undefined
  let v
  try{v=progressKeys[key].clean(value,now)}catch{return undefined}
  if(v===undefined)return undefined
  const t=JSON.stringify(v)
  return t!==undefined&&t.length<=keyCap?t:undefined
}

// The value this browser kept for a name before B1622 (undefined when none). A blocked or missing storage or bad JSON
// throws, so a caller can tell it from no value (name-store.js gives its fallback then); kept() never throws.
export function legacyRead(storage,key,name){
  const k=progressKeys[key]
  if(!k)return undefined
  if(k.form==='entry'){const all=JSON.parse(storage.getItem(key)||'{}');return all&&typeof all==='object'&&Object.hasOwn(all,name)?all[name]:undefined}
  const t=storage.getItem(k.at(name))
  return t==null?undefined:k.parse(t)
}
export const kept=(storage,key,name)=>{try{return legacyRead(storage,key,name)}catch{return undefined}}
// The offline copy, in the form the game used before (so a page from before B1622 still finds it); never throws.
export function legacyWrite(storage,key,name,value){
  const k=progressKeys[key]
  if(!k||!storage)return
  try{
    if(k.form==='entry'){const all=JSON.parse(storage.getItem(key)||'{}')||{};all[name]=value;storage.setItem(key,JSON.stringify(all))}
    else if(value===undefined||value===null||value===false)storage.removeItem?.(k.at(name))
    else storage.setItem(k.at(name),k.format(value))
  }catch{}
}
