// B941: what the ten largest towns are like, under the town's name, in the passers-by's words and in the phone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {lore,towns,townOf,feelOf,lineFor,say} from '../public/town-lore-rules.js'
import {crossings} from '../public/areas.js'

test('B941 the ten largest towns each have a character, places, things to do and lines of their own',()=>{
  assert.deepEqual(towns,['Tallinn','Tartu','Narva','Pärnu','Kohtla-Järve','Viljandi','Maardu','Rakvere','Kuressaare','Sillamäe'])
  const areas=JSON.parse(gunzipSync(readFileSync(new URL('../server/areas.json.gz',import.meta.url))))
  for(const name of towns){
    const l=lore[name];assert.ok(areas.some(a=>a[0][1]===name),name+' is a town in the area data')
    assert.ok(l.feel.length>20&&l.feel.length<=70,name+' feel');assert.ok(l.places.length>=3&&l.doing.length>=3&&l.lines.length>=3,name)
    for(const s of [...l.places,...l.lines])assert.ok(s.length<=80&&!/https?:/.test(s),s)
    for(const s of l.places)assert.match(s,/^[^:]+: /,'a place is a name and a few words')
  }
})

test('B941 a town comes from the area names; the lines go round',()=>{
  assert.equal(townOf(['Tartu maakond','Tartu','Kesklinna linnaosa']),'Tartu');assert.equal(townOf(['Harju maakond','Keila']),null);assert.equal(townOf(null),null)
  assert.equal(feelOf('Keila'),'');assert.match(feelOf('Rakvere'),/pronkspulliga/)
  const l=lore.Narva.lines;assert.equal(lineFor('Narva',0),l[0]);assert.equal(lineFor('Narva',l.length+1),l[1]);assert.equal(lineFor('Keila',0),null)
  assert.ok(say.every>=15&&say.reach<=12)
})

test('B941 the banner shows the line under the name on coming into a town, and the game loads the module',()=>{
  const c=crossings();c(['Tartu maakond','Tartu','',''],0);const r=c(['Tartu maakond','Tartu','',''],1);assert.equal(r.city,'Tartu')
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  // B1650: the town's name and its line once, when one comes into it (hud-rules.js placeName, hud.js announce).
  assert.ok(src('areas.js').includes("show({title,city,county:result.names[0],line:arrived?feel(city):''})"))
  assert.ok(src('main.js').includes("areaBanner(feelOf,announce)"));assert.ok(src('index.html').includes('<span class="feel" hidden></span>'))
  assert.ok(src('features.js').includes("import './town-lore.js' // B941"))
})
