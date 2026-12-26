// B1837: the season is a constant in the seasonal programs (winter.js): fast to build, and made again when it changes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cover,snowy,wintry,dressed,seasonGLSL} from '../public/winter.js'
import {now} from '../public/season.js'
import {T} from '../public/art.js'

const compile=m=>{const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(s);return s.fragmentShader}
const to=(season,root)=>{now.season=season;wintry(root)}

test('snow and autumn are constants of the program, not uniforms',()=>{
  assert.equal(seasonGLSL(0,1),'const float uSnow=0.;const float uAutumn=1.;\n')
  const road=snowy(new T.MeshStandardMaterial(),'road'),f=compile(road)
  assert.match(f,/const float uSnow=0\.;/);assert.doesNotMatch(f,/uniform float u(Snow|Autumn)/)
})

test('a change of season gives every seasonal material another key and program, copies in the scene too',()=>{
  const road=snowy(new T.MeshStandardMaterial(),'road'),key=road.customProgramCacheKey
  road.customProgramCacheKey=()=>'b1244road'+key()
  const copy=road.clone();copy.onBeforeCompile=road.onBeforeCompile;copy.customProgramCacheKey=()=>'copy'+road.customProgramCacheKey()
  const other=new T.MeshStandardMaterial(),before=[road,copy,other].map(m=>m.version),spring=[road,copy].map(m=>m.customProgramCacheKey())
  const root=new T.Group();root.add(new T.Mesh(undefined,copy),new T.Mesh(undefined,[other]))
  to('winter',root)
  assert.equal(cover.snow.value,1)
  assert.match(compile(road),/const float uSnow=1\.;/)
  assert.ok(road.version>before[0]&&copy.version>before[1]);assert.equal(other.version,before[2],'nothing of the season in it')
  assert.notEqual(road.customProgramCacheKey(),spring[0]);assert.notEqual(copy.customProgramCacheKey(),spring[1])
  assert.notEqual(copy.customProgramCacheKey(),road.customProgramCacheKey())
  const winter=road.customProgramCacheKey()
  to('summer',root)
  assert.match(compile(road),/const float uSnow=0\.;/);assert.notEqual(road.customProgramCacheKey(),winter)
  to('winter',root);assert.equal(road.customProgramCacheKey(),winter,'the same season, the same program')
  to('summer',root)
})

test('a roof left plain in summer keeps what was put on it later when the snow comes',()=>{
  const roof=snowy(new T.MeshStandardMaterial(),'roof')
  roof.onBeforeCompile=s=>{s.fragmentShader+='// windows'};roof.customProgramCacheKey=()=>'b1540'
  to('winter')
  const f=compile(roof)
  assert.match(f,/uSnow=1\./);assert.match(f,/\/\/ windows/);assert.match(roof.customProgramCacheKey(),/b891roof.*b1540/)
  to('summer')
})

test('B2025 the next season is put on for a compile only, and all is as it was after; spring and summer share their programs',()=>{
  to('summer');const road=snowy(new T.MeshStandardMaterial(),'road'),roof=snowy(new T.MeshStandardMaterial(),'roof')
  const root=new T.Group(),was=road.customProgramCacheKey(),plain=roof.customProgramCacheKey;root.add(new T.Mesh(undefined,road))
  const undo=dressed(root,'winter')
  assert.equal(now.season,'winter');assert.match(compile(road),/uSnow=1\./);assert.match(compile(roof),/uSnow=1\./)
  const ahead=[road,roof].map(m=>m.customProgramCacheKey())
  undo()
  assert.equal(now.season,'summer');assert.equal(cover.snow.value,0);assert.equal(road.customProgramCacheKey(),was);assert.equal(roof.customProgramCacheKey,plain)
  assert.match(compile(road),/uSnow=0\./)
  to('winter',root);assert.deepEqual([road,roof].map(m=>m.customProgramCacheKey()),ahead,'the season finds the programs made for it')
  to('summer',root);const summer=road.customProgramCacheKey()
  to('spring',root);assert.equal(road.customProgramCacheKey(),summer);to('summer',root)
})
