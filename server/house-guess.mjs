// B2262: a countryside house the building model (LoD2, server/lod2.mjs) does not have: some 95 000 of 869 000, newer than its flights, gone
// since, or a shed too small for it. The map knows its outline and hardly ever its height, and every one of them stood 6.4 m high, a tool shed
// too. What it is and how high it stands is guessed here from its outline and its address, on the server, so that every player gets the same.
// A guess is only for what nobody knows: the page puts the building model's house in its place wherever there is one (city.js mergeBlocks).
// B1803: the building register's use, storeys and year belong in known(): what it returns goes before the guess.
import {plan} from '../public/housing-rules.js'
import {within} from '../public/roadway.js'
import {ETAK} from './land.mjs'
import {listings} from '../public/plugins/maakler/rules.js'

const UNKNOWN=6.4 // tools/extract-cities.py: two storeys where the map says nothing
const out=/^(garages?|shed|barn|farm_auxiliary|greenhouse|carport|warehouse|hut|kiosk|toilets|service|industrial)$/
// {etak, h, eaves} of a house by its register entry; nothing until there is one.
const known=()=>null
export function guess(line,h,label){
  const {area,width,length}=plan(line),tag=label?.[4]||'',r=v=>Math.round(v*100)/100
  const shed=out.test(tag)||area<60||area>260&&!label||width>0&&length/width>2.6&&!label
  const etak=shed?ETAK.OUT:ETAK.HOME
  if(Math.abs(h-UNKNOWN)>.01){ // the map's own height, or its storeys
    if(h<3||h>10.5||area>700)return {etak}
    return {etak,eaves:r(Math.max(2,Math.min(h-1.2,h*.6)))}
  }
  if(area<20)return {etak,h:2.7,eaves:2}
  if(shed&&area<110)return {etak,h:r(2.2+Math.min(1.8,width*.28)),eaves:2.2}
  if(shed)return {etak,h:r(3+Math.min(3.4,width*.28)),eaves:3}
  return {etak,h:r(2.7+Math.min(3.8,width*.42)),eaves:2.7}
}
export function guessHouses(blocks,labels=[],rural=()=>true){
  return blocks.map(b=>{
    if(b.eaves||b.etak||b.step||!rural(...b.line[0]))return b
    const label=labels.find(([x,z])=>within(b.line,x,z))
    const q=known(b)||guess(b.line,b.h,label)
    // A home the game sells (Rapla's stands in what the map draws 13 m² small) is one, however small, and high enough to live in.
    if(listings.some(l=>Math.abs(l.x-b.line[0][0])<60&&Math.abs(l.z-b.line[0][1])<60&&within(b.line,l.x,l.z)))return {...b,...q,etak:ETAK.HOME,h:Math.max(q.h??b.h,3.8),eaves:Math.max(q.eaves??0,2.5)}
    return {...b,...q}
  })
}
