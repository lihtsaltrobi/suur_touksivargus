import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {signOf,picture,path,ahead,plateOf,spoken,signFor,letters} from '../public/area-signs.js'
import {labelsAt} from '../public/areas.js'
import {areasAt} from '../server/areas.mjs'
import {project} from '../public/projection.js'
import {table,plates,coast,widths} from '../public/area-signs-table.js'

const areas=JSON.parse(gunzipSync(readFileSync(new URL('../server/areas.json.gz',import.meta.url)))),names=new Set(areas.flatMap(([n])=>n.filter(Boolean)))

test('B2225: a place has the sign of its own town, a part called as its district the district\'s, and one without a sign keeps its letters',()=>{
  assert.equal(signOf('Vanalinna asum','Tallinn')[0],'vanalinn')
  assert.notEqual(signOf('Vanalinna asum','Tartu')?.[0],'vanalinn')
  assert.equal(signOf('Pirita asum','Tallinn')[0],signOf('Pirita linnaosa','Tallinn')[0])
  assert.equal(signOf('Vanalinna asum','Võru'),null);assert.equal(signOf('Andineeme küla',''),null)
})
test('B2225: every sign has its picture, and every name in the table is one of the map\'s',()=>{
  for(const [town,list] of Object.entries(table))for(const [name,[file,says,w,h]] of Object.entries(list)){
    assert.ok(existsSync(new URL('../public'+path([file]),import.meta.url)),file);assert.ok(says&&w<=1024&&h<=420,file)
    if(name!=='Telliskivi asum')assert.ok(names.has(name),town+' '+name)
  }
})
test('B2225: the letters stay until the picture has come; one that failed is asked for again; a tile is looked at once',()=>{
  const made=[],make=()=>{const q={};made.push(q);return q},sign=['x','X',1,1]
  assert.equal(picture(null,make),null);assert.equal(picture(sign,make),null);assert.equal(picture(sign,make),null);assert.equal(made.length,1)
  made[0].onerror();assert.equal(picture(sign,make),null);assert.equal(made.length,2);made[1].onload();assert.equal(picture(sign,make),made[1])
  const tile={areas:[[['Harju maakond','Tallinn'],[]],[['','','Kesklinna linnaosa'],[]],[['','','','Kadrioru asum'],[]],[['Harju maakond','Andineeme küla'],[]]]},was=made.length
  ahead(tile,make);const n=made.length;assert.equal(n,was+4);ahead(tile,make);assert.equal(made.length,n);ahead(null,make)
})
test('B2225: the small places share plates: parts of towns by name, settlements by kind, county and water',()=>{
  const all=[['Seli asum','Tallinn','','paneelmajad'],['Kitseküla asum','Tallinn','','puumajad'],['Kivimäe asum','Tallinn','','aedlinn'],['Väo asum','Tallinn','','toostus'],['Südalinna asum','Tallinn','','moodne-linn'],
    ['Kadaka asum','Tallinn','','toostus'],['Kadaka asum','Elva','','aedlinn'],['Kesklinna asum','Võru','','puumajad'],['Kesklinna asum','Pärnu','','moodne-linn'],['Kesklinna asum','Elva','','aedlinn'],['Vana-Tammelinna asum','Tartu','','aedlinn'],
    ['Mõigu asum','Tallinn','',null],['Soldino linnaosa','Narva','',null],['Lossimäed','Viljandi','',null],['Raeküla linnaosa','','',null],
    ['Antsla','Antsla','Võru maakond','vaikelinn'],['Mõisaküla','Mõisaküla','Viljandi maakond','vaikelinn'],['Mõisaküla','Mõisaküla','Harju maakond','kula'],['Kiili alev','Kiili alev','Harju maakond','vaikelinn'],
    ['Võsu alevik','Võsu alevik','Lääne-Viru maakond','alevik'],['Aasumetsa küla','Aasumetsa küla','Lääne-Viru maakond','kula'],['Käsmu küla','Käsmu küla','Lääne-Viru maakond','rannakula'],['Kasepää küla','Kasepää küla','Jõgeva maakond','rannakula'],
    ['Merekülä','Merekülä','Võru maakond','voru-ja-setomaa-kula'],['Obinitsa küla','Obinitsa küla','Võru maakond','voru-ja-setomaa-kula'],['Sänna küla / Sännä','Sänna küla / Sännä','Võru maakond','voru-ja-setomaa-kula'],
    ['Koguva küla','Koguva küla','Saare maakond','saarekula'],['Kassari küla','Kassari küla','Hiiu maakond','saarekula'],['Lemsi küla','Lemsi küla','Pärnu maakond','saarekula'],['Hullo küla','Hullo küla','Lääne maakond','saarekula'],
    ['Saare küla / Lyckholm','Saare küla / Lyckholm','Lääne maakond','rannarootsi-kula'],['Suur-Nõmmküla / Klottorp','Suur-Nõmmküla / Klottorp','Lääne maakond','rannarootsi-kula'],['Lõunaküla / Storbyn','Lõunaküla / Storbyn','Harju maakond','rannarootsi-kula']]
  for(const [title,city,county,plate] of all){assert.equal(plateOf(title,city,county),plate,title+' '+city+' '+county);if(plate)assert.ok(names.has(title),title)}
  for(const inland of ['Karksi','Vaida','Rae','Kuningaküla','Kohala'])assert.ok(!Object.values(coast).some(l=>l.split(',').includes(inland)),inland)
})
test('B2225: a plate says the name as people do, and a sign of its own goes first',()=>{
  for(const [map,says] of [['Kivimäe asum','Kivimäe'],['Südalinna asum','Südalinn'],['Uus-Tammelinna asum','Uus-Tammelinn'],['Ropka tööstuse asum','Ropka tööstus'],['Andineeme küla','Andineeme'],['Rootsiküla','Rootsiküla'],['Linna küla','Linna'],
    ['Kiili alev','Kiili'],['Viimsi alevik','Viimsi'],['Antsla','Antsla'],['Tahu küla / Skåtanäs','Tahu / Skåtanäs']])assert.equal(spoken(map),says)
  assert.equal(signFor('Elva','Elva','Tartu maakond')[0],'linn-elva');assert.equal(signFor('Verevi asum','Elva','Tartu maakond')[0],'pohi-aedlinn')
  assert.deepEqual(signFor('Tahu küla / Skåtanäs','Tahu küla / Skåtanäs','Lääne maakond')[4].lines,['Tahu','Skåtanäs']);assert.equal(signFor('Mõigu asum','Tallinn','Harju maakond'),null)
})
test('B2225: every settlement of the map has a sign or a plate, and its name fits the field there in letters one can read',()=>{
  for(const [,file] of Object.entries(plates)){assert.ok(existsSync(new URL('../public'+path(file),import.meta.url)),file[0]);const [l,t,r,b]=file[3];assert.ok(l>.05&&r<.95&&t>.1&&b<.95&&r-l>.6&&b-t>.4,file[0])}
  for(const [n] of areas)if(n[1]&&!n[2]){
    const s=signFor(n[1],n[1],n[0]);assert.ok(s,n[1]);if(!s[4])continue
    const {lines,type,field:[l,t,r,b]}=s[4],wide=Math.max(...lines.map(q=>[...q].reduce((w,c)=>{assert.ok(widths[c],c);return w+widths[c]/100},0)))
    assert.ok(wide*type<r-l&&lines.length*type<=(b-t)*s[3]/s[2],n[1]);assert.ok(type>.05,n[1]+' '+type)
  }
  assert.ok(letters(['Aa'],plates.kula)<=.14)
})
test('B2225: Telliskivi is an area of its own over Kalamaja and Pelgulinn, and nothing else has moved',()=>{
  const at=(x,z)=>labelsAt(areasAt(Math.round(x/300),Math.round(z/300)),x,z)
  assert.deepEqual(at(...project([24.729,59.4395])),['Harju maakond','Tallinn','Põhja-Tallinna linnaosa','Telliskivi asum'])
  for(const [x,z] of [[-340,-220],[-200,-150],[-30,-190],[-390,130],[-305,-5]])assert.equal(at(x,z)[3],'Telliskivi asum',x+','+z)
  for(const [x,z,name] of [[-100,-300,'Kalamaja asum'],[630,-670,'Kalamaja asum'],[-450,-50,'Pelgulinna asum'],[-420,-300,'Pelgulinna asum'],[0,0,'Kelmiküla asum'],[-200,120,'Kelmiküla asum']])assert.equal(at(x,z)[3],name,x+','+z)
})
