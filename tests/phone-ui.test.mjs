// B1839: every phone app is made of the shared parts (public/phone-ui.js, docs/phone.md): one header with Back and Close,
// no inputs, buttons, tiles or sizes of its own.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {icons,initials} from '../public/phone-ui.js'
import {brandIds} from '../public/delivery-brands.js'

const dir=new URL('../public/',import.meta.url),read=f=>readFileSync(new URL(f,dir),'utf8')
const css=read('phone.css').replace(/\/\*[\s\S]*?\*\//g,''),html=read('index.html'),phone=html.match(/<dialog id="phone"[\s\S]*?<\/dialog>/)[0]
const files=readdirSync(dir).filter(f=>f.endsWith('.js')&&!f.startsWith('phone')&&/phoneApp\.addApp\(/.test(read(f)))
const apps=files.flatMap(f=>[...read(f).matchAll(/phoneApp\.addApp\(('food-'\+brand|'[\w-]+')(,\{title:)?/g)].flatMap(m=>{
  assert.ok(m[2],f+': addApp without a title, so its header is empty')
  return m[1].startsWith("'food-'")?brandIds.map(b=>'food-'+b):[m[1].slice(1,-1)]
}))
const built=[...phone.matchAll(/<button data-app="(\w+)"/g)].map(m=>m[1])

test('every app has an icon and a colour for its tile, and shows under the shared header',()=>{
  assert.ok(files.length>=16&&apps.length>=20,files.join())
  for(const a of new Set([...built,...apps])){
    assert.ok(icons[a],a+': no icon in phone-ui.js')
    assert.ok(a.startsWith('food-')||css.includes('[data-app='+a+']{--app:'),a+': no colour in phone.css')
  }
  for(const id of ['phoneBack','phoneTitle','phoneShut'])assert.equal(phone.split('id="'+id+'"').length,2)
  for(const id of ['phoneBack','phoneShut'])assert.match(phone,new RegExp('id="'+id+'" class="ph-iconbtn"[^>]*><svg'))
})
test('an app makes its tile, screen, buttons and fields with phone-ui.js only',()=>{
  // The alert banner over the city (alarm.js) is not the phone: its OK and its mute button.
  const allowed={'alarm.js':2}
  for(const f of files){
    const s=read(f),own=[...s.matchAll(/\b(?:tag|el|make|item)\('(?:button|input|select|textarea|h[1-6])'|createElement\('(?:button|input|select|textarea)'\)/g)].length
    assert.ok(own<=(allowed[f]||0),f+': '+own+' buttons, fields or headings of its own; use button(), input(), heading() … of phone-ui.js')
    assert.match(s,/from '\.\/phone-ui\.js'/,f)
    assert.doesNotMatch(s,/getElementById\('phoneApps'\)\.append|\$\('phoneApps'\)/,f+': use mount() for the tile')
    assert.doesNotMatch(s,/phoneBack|phoneShut/,f+': Back and Close belong to the header')
  }
  for(const m of phone.matchAll(/<(button|input|select|textarea)\b([^>]*)>/g)){
    if(/data-app=|data-mode=|id="(shutter|phoneHome)"/.test(m[2]))continue // tiles, the segmented control, the shutter and the home bar
    assert.match(m[2],/class="ph-(btn|iconbtn|input)\b/,m[0])
  }
})
test('no style sheet gives one app its own buttons, fields or text sizes',()=>{
  const ids=[...files.flatMap(f=>[...read(f).matchAll(/mount\('([\w-]+)'(?:\+brand)?,[^,)]+(?:,'([\w-]+)')?/g)].map(m=>m[2]||m[1]+'App')),'cameraApp','wallApp','mathApp','food-bolt','food-wolt']
  for(const sheet of [css,read('style.css').replace(/\/\*[\s\S]*?\*\//g,'')])for(const [,sel] of sheet.matchAll(/([^{}]+)\{[^{}]*\}/g))for(const one of sel.split(',')){
    if(!ids.some(id=>one.includes('#'+id)))continue
    assert.doesNotMatch(one,/\b(button|input|select|textarea)\b|\.ph-(btn|iconbtn|input|seg)\b/,one.trim())
  }
  // Five text sizes as tokens; other sizes only where a part is a sign of its own (the paper, a big number, an iOS field).
  const sizes=[...css.matchAll(/font-size:([^;}]+)/g)].map(m=>m[1]).filter(v=>!v.startsWith('var(--'))
  assert.ok(sizes.length<=8,'text sizes outside the tokens: '+sizes)
  assert.doesNotMatch(css,/backdrop-filter|filter:blur/)
})
test('initials for people, coins and shops without a picture',()=>{
  assert.equal(initials('Kaarel'),'K');assert.equal(initials('Liisbet Tõnisson-Kuusemägi'),'LT');assert.equal(initials(''),'?');assert.equal(initials('õun'),'Õ')
})
