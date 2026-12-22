// B1522: songs that are not in git, from the server's own media folder; the court's quiet song.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,rm,truncate} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {media,mediaPath,mediaFile,most} from '../server/media.mjs'
import {song,courts,near,far,loudness,nearest,towards} from '../public/court-music-rules.js'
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
  for(const c of courts){assert.equal(nearest(c.x,c.z),0);assert.ok(Math.hypot(c.x,c.z)>15000,c.name)}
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
