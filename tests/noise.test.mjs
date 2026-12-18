// B1445: the road traffic noise along Tallinn's streets (server/noise.mjs, server/noise.json.gz from tools/pack-noise.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {load,noiseOf,noisy,decibels,source} from '../server/noise.mjs'

test('a street gets the middle band along its own line, not the loud crossing; none off the map', () => {
  // A 10 m grid 10 cells wide: the left half 40 dB, a 70 dB column at x 50–60, the rest 75; one row of no map.
  const runs=[[2,5,7,1,9,4],[0,10]],{at}=load(gzipSync(JSON.stringify({source:'t',cell:10,x0:0,z0:0,w:10,h:2,runs})))
  assert.equal(at(5,5),2);assert.equal(at(55,5),7);assert.equal(at(95,5),9);assert.equal(at(5,15),0);assert.equal(at(-1,5),0);assert.equal(at(5,25),0)
  assert.equal(noiseOf([[0,5],[60,5]],at),40,'a quiet street that touches the loud column')
  assert.equal(noiseOf([[60,5],[100,5]],at),75);assert.equal(noiseOf([[0,15],[100,15]],at),null,'off the map')
  assert.equal(noiseOf([[0,5],[0,20]],at),null,'mostly off the map')
  const ways=noisy([{line:[[60,5],[100,5]],width:7},{line:[[60,5],[100,5]],width:2},{line:[[0,15],[90,15]],width:7}],at)
  assert.equal(ways[0].noise,75);assert.ok(!('noise' in ways[1]),'a footway');assert.ok(!('noise' in ways[2]))
  assert.deepEqual([1,2,8,9].map(decibels),[35,40,70,75])
})

test('Tallinn: the main roads are loud, the side streets quiet, the country has no map', () => {
  assert.ok(noiseOf([[671,592],[677,561],[687,529],[703,498],[727,468],[778,411]])>=70,'Pärnu mnt by Vabaduse väljak')
  assert.ok(noiseOf([[1630,622],[1642,629]])>=70,'Tartu mnt')
  assert.ok(noiseOf([[-274,275],[-154,262],[-103,257],[-87,257]])<=45,'Sügise in Kassisaba')
  assert.ok(noiseOf([[-132,591],[-135,537],[-130,477],[-112,401]])<=45,'Kevade')
  assert.ok(noiseOf([[557,906],[546,844],[530,757],[527,694],[536,625]])<=50,'Roosikrantsi')
  assert.equal(noiseOf([[155000,120000],[155100,120000]]),null,'outside Tallinn: no map, traffic as before')
  assert.match(source,/Maa- ja Ruumiamet.*2022.*maanteeliiklus.*Ld/)
  assert.ok(readFileSync(new URL('../server/noise.json.gz',import.meta.url)).length<400*1024)
})
