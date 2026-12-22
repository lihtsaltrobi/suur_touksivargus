// B1522: songs that are not in git, from the server's own media folder; the court's quiet song.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,rm,truncate} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {media,mediaPath,mediaFile,most} from '../server/media.mjs'
import {song,courts,near,far,loudness,nearest,towards} from '../public/court-music-rules.js'
import {places as courtPlaces} from '../tools/fetch-courts.mjs'
import {project} from '../public/projection.js'
import {song as ski} from '../public/ski.js'

test('the folder lies beside the databases, and a test server has none of its own',()=>{
  assert.equal(mediaPath({GRAFFITI_DB:'/var/lib/touks/graffiti.sqlite'}).replaceAll('\\','/'),'/var/lib/touks/media')
  assert.equal(mediaPath({}),'media')
  assert.equal(mediaPath({GRAFFITI_DB:':memory:'}),null)
  assert.equal(mediaPath({OFFLINE:'1'}),null)
  assert.equal(mediaPath({OFFLINE:'1',MEDIA_DIR:'/x'}),'/x')
})

test('every song the game asks for is a name the server knows',()=>{
  for(const {url} of [song,ski])assert.ok(Object.hasOwn(media,url.replace('/media/','')),url)
})

test('only listed names are read, and a missing, empty or too big file is none',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'touks-media-'))
  try{
    assert.equal(await mediaFile(dir,'court.mp3'),null)
    await writeFile(join(dir,'court.mp3'),'ID3 song')
    const got=await mediaFile(dir,'court.mp3')
    assert.equal(got.type,'audio/mpeg');assert.equal(got.bytes.toString(),'ID3 song')
    await writeFile(join(dir,'graffiti.sqlite'),'secret')
    for(const name of ['graffiti.sqlite','../court.mp3','','constructor','court.mp3/','COURT.MP3'])assert.equal(await mediaFile(dir,name),null,name)
    await writeFile(join(dir,'ski.mp3'),'');assert.equal(await mediaFile(dir,'ski.mp3'),null)
    await truncate(join(dir,'ski.mp3'),most+1);assert.equal(await mediaFile(dir,'ski.mp3'),null)
    await rm(join(dir,'ski.mp3'));await mkdir(join(dir,'ski.mp3'));assert.equal(await mediaFile(dir,'ski.mp3'),null)
    assert.equal(await mediaFile(null,'court.mp3'),null)
  }finally{await rm(dir,{recursive:true,force:true})}
})

test('the song is quiet, loudest on the court and gone a little way off, and never in Tallinn',()=>{
  assert.ok(song.peak<=.25)
  assert.equal(loudness(0),song.peak);assert.equal(loudness(near),song.peak)
  assert.ok(loudness(40)<song.peak/2&&loudness(40)>0)
  assert.equal(loudness(far),0);assert.equal(loudness(Infinity),0)
  for(const c of courts)assert.equal(nearest(c.x,c.z),0)
  // Town Hall Square, Kalamaja's court, Mustamäe and Lasnamäe: a long way to the nearest court with the song.
  for(const [lon,lat] of [[24.7453,59.4372],[24.7364,59.4452],[24.69,59.405],[24.85,59.435]])assert.ok(nearest(...project([lon,lat]))>far)
})

test('the song plays by the outdoor courts of the whole country, each place once',()=>{
  assert.equal(courts[0].name,'Varbola')
  assert.ok(courts.length>400&&courts.every(c=>Number.isFinite(c.x)&&Number.isFinite(c.z)))
  const polva=project([27.06,58.06])
  assert.ok(nearest(...polva)<3000)
  assert.ok(Math.min(...courts.slice(1).map(c=>Math.hypot(c.x-courts[0].x,c.z-courts[0].z)))>60)
  const at=(id,lat,lon,tags={})=>({type:'way',id,center:{lat,lon},tags:{leisure:'pitch',sport:'basketball',...tags}})
  const list=courtPlaces([at(1,58.06,27.06),at(2,58.0601,27.06),at(3,58.07,27.06),at(4,58.08,27.06,{indoor:'yes'}),
    at(5,58.09,27.06,{access:'private'}),at(6,58.1,27.06),{type:'node',id:7,lat:58.11,lon:27.06,tags:{}}],new Set(['way6']))
  assert.equal(list.length,3)
  assert.ok(list.every(p=>p.every(Number.isInteger)))
})

test('the level moves without jumps and settles',()=>{
  let level=0
  for(let i=0;i<60;i++){const next=towards(level,song.peak,1/60);assert.ok(next-level<=song.peak/song.rise/60+1e-9);level=next}
  assert.ok(level>0&&level<song.peak)
  for(let i=0;i<200;i++)level=towards(level,song.peak,1/60)
  assert.equal(level,song.peak)
  for(let i=0;i<200;i++)level=towards(level,0,1/60)
  assert.equal(level,0)
})
