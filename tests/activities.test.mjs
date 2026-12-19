// B1003: an activity in every kind of place from the map, and the Energia avastuskeskus's two experiments.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {acts,actOf,lineOf,lab,isLab,standAt} from '../public/activities-rules.js'

const load=f=>{const d=JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f+'.json.gz',import.meta.url))));return Array.isArray(d)?d:d.places}

test('B1003 every kind of place in the map data has an activity with lines of its own',()=>{
  const kinds=new Set(['places','town-places','stations'].flatMap(f=>load(f).map(q=>q.kind)))
  for(const k of kinds)assert.ok(acts[k],k+' has an activity')
  for(const [k,a] of Object.entries(acts)){assert.ok(a.label&&a.lines.length,k);for(const l of a.lines)assert.ok(l.length<=120,k+': '+l)}
})

test('B1003 the lines go round; a shop from the map keeps its till and mirror instead',()=>{
  const a=acts.kino;assert.equal(lineOf(a,0),a.lines[0]);assert.equal(lineOf(a,a.lines.length),a.lines[0]);assert.equal(lineOf(a,-1),a.lines.at(-1))
  assert.equal(actOf({kind:'pood'},true),null);assert.equal(actOf({kind:'muuseum'}),acts.muuseum);assert.equal(actOf({kind:'nope'}),null)
  assert.ok(acts.majutus.heal>0&&acts.majutus.rest>0)
})

test('B1003 the Energia avastuskeskus is in the data, and its two stands are apart and reachable',()=>{
  const e=load('places').find(q=>q.name===lab.name);assert.ok(e&&e.kind==='muuseum',lab.name)
  assert.ok(isLab(e));assert.ok(!isLab({name:'Proto avastuskeskus'}))
  assert.equal(standAt(lab.plasma.x,lab.plasma.z),'plasma');assert.equal(standAt(lab.static.x,lab.static.z),'static');assert.equal(standAt(0,3),null)
  assert.ok(Math.hypot(lab.plasma.x-lab.static.x,lab.plasma.z-lab.static.z)>2*lab.reach)
})

test('B1003 the game registers the activities in the rooms',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.ok(src('features.js').includes("import './activities.js' // B1003"))
  const m=src('activities.js');assert.ok(m.includes('extras.push((w,place)=>{'));assert.ok(m.includes('if(menu&&atCounter(menu,x,z))return'))
})
