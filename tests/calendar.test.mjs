// B2025: the game's date goes on by the server's clock, a season a week, and a weather station changes it for an hour.
import test from 'node:test'
import assert from 'node:assert/strict'
import {dateAt,dateText,seasonAt,shownSeason,seasonMs,began} from '../public/calendar-rules.js'
import {fresh,apply,current,wish,holdSeason} from '../public/weather-station-rules.js'
import {climateStore} from '../server/climate.mjs'

const week=n=>began+n*seasonMs
test('it begins with the first of March and every week has its season, four weeks a year',()=>{
  assert.equal(dateText(dateAt(began)),'1. märts');assert.equal(seasonMs,7*86400e3)
  assert.deepEqual([0,1,2,3,4,5].map(n=>seasonAt(week(n))),['spring','summer','autumn','winter','spring','summer'])
  assert.deepEqual([0,1,2,3,4].map(n=>dateText(dateAt(week(n)))),['1. märts','1. juuni','1. september','1. detsember','1. märts'])
  assert.deepEqual([1,2,3,4].map(n=>dateText(dateAt(week(n)-1))),['31. mai','31. august','30. november','28. veebruar'])
  assert.equal(new Intl.DateTimeFormat('en',{timeZone:'Europe/Tallinn',weekday:'long',hour:'numeric',hourCycle:'h23'}).format(week(1)),'Saturday, 04')
})
test('every date of the year comes once and in order, and each season keeps to its months',()=>{
  const seen=[];for(let t=began;t<week(4);t+=10*60e3){const d=dateAt(t),text=dateText(d);if(seen.at(-1)!==text)seen.push(text)
    assert.equal(d.season,['winter','spring','summer','autumn'][Math.floor(d.month%12/3)]);assert.ok(d.next>t&&d.next-t<=seasonMs)}
  assert.equal(seen.length,365);assert.equal(new Set(seen).size,365);assert.ok(seen.includes('24. detsember')&&seen.includes('24. veebruar'))
  assert.equal(seasonAt(began-1),'winter','the time before the first year is a year too')
})
test('a season set at a station holds an hour, over a change of the date as well, and then the date goes on',()=>{
  const t=week(1)-30*60e3,s=apply(fresh('spring'),wish({at:0,season:'winter'}),t)
  assert.equal(shownSeason(s,t),'winter');assert.equal(shownSeason(s,t+holdSeason-1),'winter')
  assert.equal(shownSeason(s,t+holdSeason),'summer');assert.equal(current(s,t+holdSeason).chosen,null)
  assert.equal(shownSeason(null,t),'spring')
})
test('the server: a row from before the calendar follows the date; a set season comes back over a restart until its time',async()=>{
  const {mkdtempSync,rmSync}=await import('node:fs'),{join}=await import('node:path'),{tmpdir}=await import('node:os'),{DatabaseSync}=await import('node:sqlite')
  const dir=mkdtempSync(join(tmpdir(),'calendar-')),file=join(dir,'g.db'),t=week(2)+1000
  try{
    climateStore(file).close()
    const db=new DatabaseSync(file);db.prepare('INSERT INTO climate(id,state,at) VALUES (1,?,?)').run(JSON.stringify({season:'winter',weather:null,next:{season:0,weather:0}}),t);db.close()
    const a=climateStore(file);assert.equal(a.view(t).season,'autumn');a.done({kind:'season',value:'spring',at:1},t);a.close()
    const b=climateStore(file);assert.equal(b.view(t).season,'spring');assert.equal(b.view(t+holdSeason).season,'autumn');b.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
