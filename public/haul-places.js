// B2113: the yards of the hauliers all over Estonia, made-up firms by real streets. x, z: the middle of the yard's edge at the street; out:
// the way from it to the street; town: where to (the allative), at: where. The yard's own measures are haul-rules.js yard. Found with
// tools/haul-yards.mjs; the ways between them and the spots where K puts the lorry down are haul-roads.js, from tools/haul-places.mjs,
// which also drives a lorry with its trailer over all of them.
import {between,spots} from './haul-roads.js'
export const places=[
  {id:'muuga',name:'Muuga Meretagune',sort:'sadamaladu',town:'Muugale',at:'Muugal',x:12458.6,z:-6068.9,out:[-.6522,.7581],colour:0x2f6f8f},
  {id:'juri',name:'Ringi Riiul',sort:'ladu',town:'Jürisse',at:'Jüris',x:9254.7,z:8301.7,out:[-.1699,-.9855],colour:0xb5652b},
  {id:'rakvere',name:'Tarva Vorst ja Vurst',sort:'tehas',town:'Rakverre',at:'Rakveres',x:92227.7,z:6035.4,out:[.0799,.9968],colour:0x9a3f3a},
  {id:'narva',name:'Kose Kangas',sort:'vabrik',town:'Narva',at:'Narvas',x:194295.8,z:561.3,out:[-.1299,-.9915],colour:0x54648c},
  {id:'imavere',name:'Laud ja Latt',sort:'saeveski',town:'Imaverre',at:'Imaveres',x:60160.4,z:77725.4,out:[-.5725,-.8199],colour:0x5f7a3c},
  {id:'tartu',name:'Emajõe Kohuke',sort:'piimatööstus',town:'Tartusse',at:'Tartus',x:117164,z:119418.4,out:[.9852,-.1712],colour:0x3f7fb0},
  {id:'parnu',name:'Suveots',sort:'ladu',town:'Pärnusse',at:'Pärnus',x:-10008.5,z:116214.5,out:[-.8743,-.4854],colour:0xc08a2e},
  {id:'valga',name:'Piiri Pakk',sort:'pakendivabrik',town:'Valka',at:'Valgas',x:79401.2,z:180938.4,out:[-.0252,.9997],colour:0x7a5a8c},
  {id:'koidula',name:'Viimane Peatus',sort:'piiriterminal',town:'Koidulasse',at:'Koidulas',x:170855.6,z:171467,out:[.9997,-.0237],colour:0x4f7f74},
  {id:'muhu',name:'Muhu Mari',sort:'talukaupade ladu',town:'Muhusse',at:'Muhus',x:-86109.7,z:93406.8,out:[.9824,.1867],colour:0x8c4a3a,island:true}
]
export const byId=Object.fromEntries(places.map(q=>[q.id,q]))
// The one ferry of these ways goes from Virtsu to Kuivastu.
export const onIsland=p=>p.x<-73600&&p.z>8e4&&p.z<14e4
export const harbour={main:{x:-70271,z:96300,name:'Virtsu sadam'},island:{x:-76901,z:96461,name:'Kuivastu sadam'}}
// {m: metres by road, ferry} between two places.
export const roads=(a,b)=>{const q=between[a+'-'+b];return {m:q?.[0]||0,ferry:!!byId[a]?.island!==!!byId[b]?.island}}
// Where the skip puts the lorry on the way from a to b: some two kilometres before the ferry, or before the end. {x, z, a, b: the trailer's
// heading, near: the next stop}.
export function spotOf(a,b,crossed=false){
  const q=between[a+'-'+b];if(!q)return null
  const sea=roads(a,b).ferry,s=spots[sea&&!crossed?q[2]:q[1]];if(!s)return null
  return {x:s[0],z:s[1],a:s[2],b:s[3],near:sea&&!crossed?byId[a].island?'island':'main':b}
}
