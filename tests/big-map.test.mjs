// B2162: the big map: what stands on it and with a name, its switches, its ground, and that nothing of the older map is lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {groups,groupOf,readOff,writeOff,namesAt,opening,fitted,short,laidOut,rankOf,taxiText,FIRST,nearestOf} from '../public/big-map-rules.js'
import {SIZE,scaleOf,levelOf,wanted,boxOf,plansOf,wayClass,outlines} from '../public/map-ground-rules.js'
import {woodRows,greenRows} from '../server/map-plan.mjs'
import {kinds} from '../public/spots.js'
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),html=src('index.html'),css=src('window.css'),map=src('big-map.js'),trip=src('trip.js')
const measure=t=>t.length*9,crowd=(n,w,h)=>Array.from({length:n},(_,i)=>({key:'k'+i,u:(i*137.5)%w,v:(i*71.3)%h,name:'Koht number '+i,rank:i%9}))
const boxOfName=(q,sign=26,line=20)=>{const wide=measure(q.t.name)+6,r=sign/2;return q.left?[q.t.u-r-4-wide,q.t.v-line/2,q.t.u-r-1,q.t.v+line/2]:[q.t.u+r+1,q.t.v-line/2,q.t.u+r+4+wide,q.t.v+line/2]}

test('at most twelve names at first sight, on a computer and on a phone, and more as one zooms in',()=>{
  assert.equal(FIRST,12);assert.equal(namesAt(.001),12)
  for(const [w,h] of [[1440,900],[390,844],[844,390],[360,740]]){
    const s=opening(w,h);assert.equal(namesAt(s),12,w+' x '+h)
    const out=laidOut(crowd(300,w,h),{w,h,n:namesAt(s),measure}),named=out.filter(q=>q.named);assert.ok(named.length<=12&&named.length>2,String(named.length))
  }
  assert.ok(namesAt(3)>12&&namesAt(8)>=namesAt(3)&&namesAt(11)<=30)
})
test('no name lies over another, over a sign or under the window, and none is cut by the edge',()=>{
  const taken=[[0,0,300,120],[0,700,1440,900]],out=laidOut(crowd(300,1440,900),{w:1440,h:900,n:30,measure,taken}),hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
  const names=out.filter(q=>q.named).map(q=>boxOfName(q)),signs=out.filter(q=>!q.dot).map(({t})=>[t.u-13,t.v-13,t.u+13,t.v+13]),all=[...names,...signs,...taken]
  assert.ok(names.length>12)
  for(let i=0;i<names.length;i++){const b=names[i];assert.ok(b[0]>=0&&b[2]<=1440&&b[1]>=0&&b[3]<=900);for(let k=0;k<all.length;k++)if(k!==i)assert.ok(!hit(b,all[k]),i+' over '+k)}
})
test('a thing without room for its sign is a dot, never gone without a trace, and players always have theirs',()=>{
  const things=[{key:'a',u:100,v:100,name:'A',rank:1},{key:'b',u:112,v:100,name:'B',rank:2},{key:'p',u:104,v:102,name:'Mari',rank:-1,top:true}],out=laidOut(things,{w:400,h:400,n:12,measure})
  assert.deepEqual(out.map(q=>[q.t.key,!!q.dot]),[['p',false],['a',true],['b',true]])
})
test('every kind of place has a switch, and the switches are remembered',()=>{
  assert.deepEqual(groups.map(g=>g[1]),['Lugu','Tööd','Mängud','Poed','Kodud','Jaamad','Vaated','Muu'])
  for(const k of Object.keys(kinds))if(k!=='town')assert.ok(groups.some(g=>g[0]===groupOf(k)),k)
  // B2160: a train station needs nothing but its kind.
  assert.equal(groupOf('station'),'station');assert.equal(groupOf('town'),'')
  assert.deepEqual([...readOff(writeOff(new Set(['shop','home'])))],['shop','home'])
  for(const bad of [null,'','{','5','{"a":1}','["zz"]'])assert.equal(readOff(bad).size,0)
  assert.match(map,/keep\(store,writeOff\(off\)\)/);assert.match(map,/readOff\(stored\(store\)\)/)
})
test('the nearer and the weightier comes first',()=>{
  assert.ok(rankOf('story',500)<rankOf('shop',0));assert.ok(rankOf('game',10)<rankOf('game',900));assert.ok(rankOf('story',0,{part:'main'})<rankOf('story',0))
  assert.equal(short('Kalapüük · Harku järv'),'Kalapüük')
})
test('one main button, in Estonian, with the real price',()=>{
  const goal={x:1,z:1},pin=goal
  assert.deepEqual(taxiText({pin,quote:10,why:''},goal),['Takso siia · €10',true,''])
  assert.deepEqual(taxiText({quote:0},null),['Takso siia',false,'Vali enne sihtkoht'])
  assert.deepEqual(taxiText({pin,why:'Otsin teed · üks hetk'},goal),['Takso siia',false,'Otsin teed · üks hetk'])
  assert.equal(taxiText({phase:'come',pin},goal)[0],'Tühista takso');assert.equal(taxiText({phase:'ride',riding:true},goal)[1],false)
})
test('the view that fits a way holds all its points clear of the window',()=>{
  const points=[{x:0,z:0},{x:4000,z:-900},{x:-300,z:2500}]
  for(const [w,h] of [[1440,900],[390,844],[844,390]]){
    const o={top:100,bottom:120,side:50},q=fitted(points,w,h,o)
    for(const p of points){const u=w/2+(p.x-q.x)*q.scale,v=h/2+(p.z-q.z)*q.scale;assert.ok(u>=o.side-1&&u<=w-o.side+1&&v>=o.top-1&&v<=h-o.bottom+1,[w,u,v].join())}
  }
})
test('the pictures of the ground cover the view, are few, and are of the level that is sharp there',()=>{
  for(const scale of [.0025,.05,.45,1,2,4,11])for(const [w,h] of [[1440,900],[780,1688]]){
    const list=wanted(700,-900,scale,w,h),level=levelOf(scale),side=SIZE/scaleOf(level)
    assert.ok(list.every(t=>t.level===level)&&list.length<=40,scale+' '+list.length);assert.ok(scaleOf(level)>=scale*.8)
    for(const [u,v] of [[-.499,-.499],[.499,.499],[0,0],[.499,-.499]]){const a=700+u*w/scale,b=-900+v*h/scale;assert.ok(list.some(t=>{const [x,z]=boxOf(t);return a>=x&&a<=x+side&&b>=z&&b<=z+side}),scale+' '+a+','+b)}
  }
  assert.ok(plansOf(0,0,500).length>=1);assert.deepEqual([3,5,8,12].map(wayClass),[0,1,2,3])
})
test('the edge of a green is a slanting line, not a staircase, and trees make one where the land cover is not known',()=>{
  const on=(c,r)=>c+r<6,[ring]=outlines(on,10,10,0,0);assert.ok(ring.length<=12,JSON.stringify(ring))
  assert.equal(outlines(()=>false,10,10,0,0).length,0)
  assert.equal(outlines((c,r)=>r<2||r>7,10,10,0,0).length,2)
  const trees=[];for(let x=-60;x<=60;x+=5)for(let z=-60;z<=60;z+=5)trees.push(x,z)
  assert.ok(woodRows(trees,0,0).length>5);assert.equal(woodRows([0,0,100,100],0,0).length,0);assert.equal(greenRows('0'.repeat(900),0,0).length,0)
})
test('nothing of the older map is lost',()=>{
  const has=(what,text,...res)=>{for(const r of res)assert.match(text,r,what)}
  has('the way, its points and the taxi',map,/w\.trip\?\.line\(c,zoom,true\)/,/w\.trip\?\.points/,/held/,/w\.taxi\?\.route/,/w\.taxi\?\.pin|w\.taxi\.pin/)
  has('players, friends and a party',map,/net\.players/,/mates\.of\(q\)/,/of seen\(\)/,/guides\.target/)
  has('jobs, stories and places from the one list',map,/w\.trip\?\.known\(\)/,/w\.trip\?\.nation/);has('the list',trip,/spots\(/)
  has('what jobs put there',map,/w\.fares\?\.pin/,/w\.run\?\.pin/,/w\.errand\?\.pin/,/w\.prangli\?\.pin/,/w\.destination/)
  has('events: marks, search rings, districts',map,/of mapMarks/,/of mapAreas/,/of mapPaint/)
  has('coach, stops, airfield, pistes and lifts',map,/w\.coach\?\.map/,/network\.stops/,/airfield\(/,/a\.pistes/,/a\.lifts/)
  has('schools, doors, mayors, cash',map,/'Kool'/,/t\.doors/,/'Linnapea '/,/near\.atm/)
  has('the aerial photo',map,/'\/atlas\/'/,/'Aerofoto'/)
  has('the sources line',map,/\$\('sources'\)\.textContent=.*OpenStreetMap contributors.*Maa- ja Ruumiamet/)
  has('keys',map,/KeyT/,/KeyL/,/Enter/,/ArrowLeft/,/NumpadAdd/);has('wheel, fingers, pad',map,/onwheel/,/touches\.size>1/,/push\(a,b,zoomBy,dt\)/)
  for(const id of ['big','trip','mapGoal','tripInfo','tripPoints','tripEdit','tripAdd','tripUndo','tripClear','tripSearch','tripKinds','tripResults','tripCard','zoomIn','zoomOut','mapMe','tripAll','taxi','taxiInfo','mapKeys','sources'])assert.ok(html.includes('id="'+id+'"'),id)
  assert.match(src('players.js'),/box\.id='who'/)
})
test('B2435: nothing lies over the map but a column of signs: no bar of switches, every list and the players shut at first',()=>{
  const panel=src('map-panel.js'),list=src('map-kinds.js'),bar=css.match(/#mapBar\{[^}]*\}/)[0]
  assert.ok(!html.includes('id="mapKinds"'));assert.doesNotMatch(bar,/background/)
  assert.match(panel,/w\.map\.opening=[\s\S]{0,260}be\('shut'\)/);assert.match(src('players.js'),/let open=false/)
  for(const m of list.matchAll(/import .*groups/g))assert.ok(m)
  assert.match(list,/for\(const \[id,name,sign\] of groups\)if\(id!=='story'\)tab\(/);assert.match(src('story-book.js'),/tab\(\{id:'missions',name:'Missioonid',sign:'✦',first:true/)
  assert.match(list,/w\.map\.layers/)
})
test('B2435: a list has the nearest of its kind first, each once, none without a name or not yet found',()=>{
  const at=(kind,name,x,more)=>({kind,name,x,z:0,...more}),l=[at('shop','Kaugel',900),at('shop','Ligi',10),at('shop','Ligi',12),at('atm','Sularaha',5),at('shop','',1),at('shop','Peidus',2,{found:false}),at('home','Kodu',3)]
  assert.deepEqual(nearestOf(l,'shop',{x:0,z:0}).map(q=>[q.s.name,q.far]),[['Ligi',10],['Kaugel',900]])
  assert.deepEqual(nearestOf(l,'more',{x:0,z:0}).map(q=>q.s.name),['Sularaha']);assert.equal(nearestOf(l,'shop',{x:0,z:0},1).length,1)
})
test('the window: the whole screen, no round corners or blur, still when motion is not wanted, words of 12 px and up',()=>{
  const own=css.slice(css.indexOf('/* B2162'),css.indexOf('/* B2165')) /* the map's own, not what follows in the file */;assert.match(own,/#atlas\{[^}]*width:100vw;height:100dvh/)
  assert.doesNotMatch(own,/border-radius:[1-9]|blur\(|text-overflow/);assert.match(own,/prefers-reduced-motion:no-preference/)
  for(const m of own.matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g))assert.ok(+m[1]>=12,m[0])
  for(const m of map.matchAll(/'(\d+)px '\+FONT|(\d+)px '\+FONT/g))assert.ok(+(m[1]||m[2])>=13,m[0])
})
