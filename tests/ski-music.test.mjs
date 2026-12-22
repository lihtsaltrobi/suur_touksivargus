// B1065: a quiet song while skiing, faded in and out (public/ski.js song, songLevel; ski-music.js plays it).
import test from 'node:test'
import assert from 'node:assert/strict'
import {song,songLevel,skiing} from '../public/ski.js'

test('the ski song rises to a quiet peak while skiing and fades to silence after the run',()=>{
  assert.equal(song.url,'/media/ski.mp3') // served from the server's media folder, not from git
  assert.ok(song.peak<=.3)
  let level=0
  for(let i=0;i<60;i++)level=songLevel(level,true,1/60)
  assert.ok(Math.abs(level-song.peak/song.rise)<1e-9)
  for(let i=0;i<240;i++)level=songLevel(level,true,1/60)
  assert.equal(level,song.peak)
  for(let i=0;i<song.fall*60-1;i++)level=songLevel(level,false,1/60)
  assert.ok(level>0)
  level=songLevel(level,false,1/60)
  assert.ok(level<1e-9)
  assert.equal(songLevel(0,false,1),0)
})

test('only skis and a snowboard count as skiing',()=>{
  assert.equal(skiing('Ski'),true);assert.equal(skiing('Board'),true)
  assert.equal(skiing('Bolt'),false);assert.equal(skiing(''),false);assert.equal(skiing(undefined),false)
})
