// B2040: every setting there is, the tab it is on and the name it is kept under in the browser. A setting that is lost, or
// moved so that a player's choice is forgotten, fails here; a new one gets a line. What the "Controls" window (H) had before is
// all in it, with the sound, the music and the order of the controller's buttons.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {setting,settingsOf,resetTab,itemsOf,tabs,knownTab} from '../public/settings-list.js'
import {textWidth} from '../dev/ui-text.mjs'
import {PLACE} from '../dev/ui-check.mjs'

const dir=new URL('../public/',import.meta.url),read=f=>readFileSync(new URL(f,dir),'utf8')
const kept={ // id: [module, tab, key in the browser]
  graphics:['quality.js','graafika','graphics'],renderer:['settings-renderer.js','graafika','renderer'],aa:['taa.js','graafika','aa'],tone:['tone.js','graafika','toneMap'],
  ao:['ao.js','graafika','ao'],bloom:['bloom.js','graafika','bloom'],dof:['talk-focus.js','graafika','talkFocus'],speedblur:['speed-blur.js','graafika','speedBlur'],hitfx:['hitfx.js','graafika','hitfx'],
  sound:['sound.js','heli','sound'],soundVolume:['sound.js','heli','soundVolume'],musicVolume:['music.js','heli','musicVolume'],music:['music.js','heli','music'],roofSong:['rooftops.js','heli','own'],carSongs:['tyre-song.js','heli','carSongs'],microphone:['voice-settings.js','heli','microphone'],
  lookSpeed:['camera-settings.js','kaamera','lookSpeed'],invertY:['camera-settings.js','kaamera','invertY'],shake:['camera-settings.js','kaamera','shake'],levelHorizon:['camera-settings.js','kaamera','levelHorizon'],
  hudSize:['screen.js','graafika','hudSize'],
  gearbox:['cab.js','juhtimine','gearbox'],wheelDevice:['wheel-device.js','pult','wheelDevice'], // B2114
  aids:['driving-aids.js','juhtimine','aids'],lockon:['lockon.js','juhtimine','lockon'],keyScheme:['key-scheme.js','juhtimine','keyScheme'],
  deadZone:['camera-settings.js','pult','deadZone'],rumble:['camera-settings.js','pult','rumble'],assist:['assist.js','pult','assist'],padOrder:['controls.js','pult','padOrder'],
  keys:['key-scheme.js','klahvid','keyScheme'],
  calm:['keys.js','mang','calm'] // B2436: the server holds it
}
const rulesOf={renderer:'renderer-rules.js',padOrder:'pad-buttons.js'}
test('no setting is lost, none is on another tab, and each is kept under its old name',()=>{
  const found={}
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='settings-list.js')){
    const s=read(f);if(!/from '\.\/settings-list\.js'/.test(s))continue
    for(const m of s.matchAll(/setting\(\{id:'(\w+)',tab:'(\w+)'/g))found[m[1]]=[f,m[2]]
    if(f==='camera-settings.js')for(const m of s.matchAll(/(?:slider|flag)\('(\w+)',\{tab:'(\w+)'/g))found[m[1]]=[f,m[2]]
  }
  assert.deepEqual(Object.keys(found).sort(),Object.keys(kept).sort())
  for(const [id,[file,tab,key]] of Object.entries(kept)){
    assert.deepEqual(found[id],[file,tab],id);assert.ok(tabs.some(t=>t[0]===tab),id)
    const rules=rulesOf[id]||file.replace('.js','-rules.js');let text=read(file);try{text+=read(rules)}catch{}
    assert.ok(text.includes("'"+key+"'"),id+' is kept as '+key)
  }
})
test('nothing adds lines to the settings by another way, and everything that says where they are names the new place',()=>{
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js')&&!/^renderer/.test(f)))assert.doesNotMatch(read(f),/controlsSettings|[H☰] → Juhtimine/,f)
  assert.match(read('settings-renderer.js'),/import\('\.\/renderer-row\.js'\)\)\.choose\(mode\)/)
  assert.match(read('hud.js'),/\$\('keys'\)\.onclick=.*toggleSettings\(\)/);assert.match(read('index.html'),/id="keys" data-key="KeyH">.*?<b>Seaded<\/b>/)
  assert.match(read('join.js'),/openSettings\(\)/);assert.match(read('style.css'),/\.joining>:is\(#[^)]*\.win\)\[open\]/,"an id in it, or .joining>:not(#…) hides the window")
})
test('a tab has its lines in order, and its button puts back the defaults of that tab alone',()=>{
  const state={a:5,b:true,c:1}
  setting({id:'b',tab:'heli',order:2,now:()=>state.b,reset(){state.b=false},kept:'Üks asi jäi.'})
  setting({id:'a',tab:'heli',order:1,items:()=>[[5,'Viis']],now:()=>state.a,reset(){state.a=0}})
  setting({id:'c',tab:'kaamera',order:1,now:()=>state.c,reset(){state.c=0}})
  assert.deepEqual(settingsOf('heli').map(s=>s.id),['a','b']);assert.deepEqual(itemsOf(settingsOf('heli')[0]),[[5,'Viis']])
  assert.equal(resetTab('heli'),'Vaikimisi seaded on tagasi. Üks asi jäi.');assert.deepEqual(state,{a:0,b:false,c:1})
  setting({id:'a',tab:'heli',order:3,now:()=>0});assert.deepEqual(settingsOf('heli').map(s=>s.id),['b','a'],'said again, it takes the place of the first')
  assert.equal(knownTab('klahvid'),'klahvid');assert.equal(knownTab('x'),'graafika');assert.equal(knownTab(null),'graafika')
})
test('every choice fits its place on a phone of 360 px',async()=>{
  const words=[]
  for(const f of ['tone','taa','ao','bloom','hitfx','driving-aids','lockon','assist'])words.push(...Object.values((await import('../public/'+f+'-rules.js')).labels))
  words.push(...Object.values((await import('../public/quality-rules.js')).presetNames),...Object.values((await import('../public/music.js')).labels))
  for(const w of words.flatMap(w=>w.split(/\s+/)))assert.ok(textWidth(w,PLACE.arrows.size)<=PLACE.arrows.room,w)
})
