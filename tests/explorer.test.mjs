// B2102: the explorer: what counts, how a visit is told from a crossing or a teleport, what is kept.
import test from 'node:test'
import assert from 'node:assert/strict'
import {part,share,markAt,kindOf,shortOf,prizeOf,badgeOf,nearest,pointsOf} from '../public/explorer-rules.js'
import {catalogue,explorerBook,follower} from '../server/explorer.mjs'
import {streetOf,idOf} from '../server/explorer-find.mjs'
import {settlement} from '../server/areas.mjs'
import {archiveWays} from '../server/geo.mjs'

const map=catalogue(),townAt=name=>map.towns.findIndex(t=>t.name===name)

test('per cent: whole ones, and 100 only for all of them',()=>{
  assert.equal(part(0,10),0);assert.deepEqual([share(0,9),share(1,24000),share(25,1000),share(20,1000),share(30,100)],['0 %','0,1 %','2,5 %','2 %','30 %']);assert.equal(part(1625,1626),99);assert.equal(part(1626,1626),100)
  assert.equal(markAt(163,1626),10);assert.equal(markAt(164,1626),0);assert.equal(markAt(1626,1626),100)
  assert.equal(markAt(1,2),0);assert.equal(markAt(2,2),100)
})
test('the kind of a settlement is in its name; a town brings more than a small one, a village nothing',()=>{
  assert.deepEqual(['Tallinn','Aespa alevik','Järva-Jaani alev','Tammiste küla'].map(kindOf),['linn','alevik','alev','küla']);assert.equal(shortOf('Saku alevik'),'Saku')
  assert.ok(prizeOf('Tallinn',1626)>prizeOf('Keila',112)&&prizeOf('Keila',112)>prizeOf('Saku alevik',20)&&prizeOf('Tammiste küla',119)===0)
  assert.equal(badgeOf('Keila').letter,'K');assert.deepEqual(badgeOf('Keila'),badgeOf('Keila'))
})
test('a street\'s nearest point',()=>{
  assert.deepEqual(nearest([[0,0,100,0]],50,30),[30,50,0]);assert.deepEqual(pointsOf([10,10,5,0,0,5]),[[10,10],[15,10],[15,15]])
})
test('the list: Tallinn, every town, no street twice, each on a line in its settlement',()=>{
  assert.ok(map.total>20000);for(const n of['Tallinn','Tartu','Narva','Pärnu','Keila','Paide'])assert.ok(townAt(n)>=0,n)
  assert.equal(map.at.size,map.towns.reduce((n,t)=>n+t.streets.length,0))
  for(const t of map.towns)for(const [name,m,lines] of t.streets)assert.ok(name&&m>0&&lines.length&&!/suund\)| — /.test(name),t.name+' '+name)
})
test('the same name in two settlements is two streets',()=>{
  const ids=map.towns.flatMap(t=>t.streets.flatMap((s,i)=>s[0]==='Aia'?[t.ids[i]]:[]));assert.ok(ids.length>20);assert.equal(new Set(ids).size,ids.length)
})
// Goes along lines of streets the way a player's snapshots do.
function world(){
  const book=explorerBook(':memory:',map),got=[],f=follower({ways:archiveWays,map,known:book.has,found:(p,id,now)=>{const r=book.found(p.uid,p.name,id,now);if(r)got.push(r)}})
  return {book,got,f}
}
const street=(town,name)=>{const t=map.towns[townAt(town)];return t.streets.find(s=>s[0]===name)}
async function go(f,p,line,speed,t0=Date.now()){
  let t=t0;p.x=line[0][0];p.z=line[0][1];await f.look(p,t)
  for(let k=1;k<line.length;k++){const l=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]),n=Math.max(1,Math.round(l/speed));for(let q=1;q<=n;q++){p.x=line[k-1][0]+(line[k][0]-line[k-1][0])*q/n;p.z=line[k-1][1]+(line[k][1]-line[k-1][1])*q/n;await f.look(p,t+=1000)}}
  return t
}
const longest=(town,name)=>pointsOf(street(town,name)[2].slice().sort((a,b)=>pointsOf(b).length-pointsOf(a).length)[0])
test('on foot and in a car a street counts once; in the air, by a teleport or without going it does not',async()=>{
  for(const speed of[1.5,16]){
    const {got,f,book}=world(),p={uid:'a',name:'Mari',room:'city'}
    await go(f,p,longest('Tallinn','Pikk'),speed)
    const names=got.map(r=>map.towns[r.k].streets[r.i][0]);assert.ok(names.includes('Pikk'),speed+' m/s: '+names);assert.equal(new Set(names).size,names.length)
    const n=got.length;await go(f,p,longest('Tallinn','Pikk'),speed,Date.now()+1e6);assert.ok(book.view('a').n>=n);assert.equal(got.filter(r=>map.towns[r.k].streets[r.i][0]==='Pikk').length,1)
  }
  const line=longest('Tallinn','Pikk')
  for(const extra of[{heli:{k:0}},{boat:1},{room:'kasiino'},{dead:1}]){const {got,f}=world();await go(f,{uid:'a',name:'Mari',room:'city',...extra},line,5);assert.equal(got.length,0,JSON.stringify(extra))}
  const {got,f}=world(),p={uid:'a',name:'Mari',room:'city',x:0,z:0};let t=Date.now()
  await f.look(p,t);for(const [x,z] of[line[0],[5000,5000],line[1],[9000,0],line[0]]){p.x=x;p.z=z;await f.look(p,t+=1000)}
  for(let k=0;k<20;k++)await f.look(p,t+=1000)
  assert.equal(got.length,0)
})
test('a small settlement whole: the last street says so, the first to finish is kept, the badge is theirs',async()=>{
  const k=map.towns.findIndex(t=>/alevik$/.test(t.name)&&t.streets.length>3&&t.streets.length<12),t=map.towns[k],book=explorerBook(':memory:',map);let r
  assert.equal(book.wear('a',k),false)
  for(const who of['a','b'])for(const id of t.ids){r=book.found(who,who==='a'?'Mari':'Juku',id,1e12+(who==='b')*1000);assert.equal(!!r.done,id===t.ids.at(-1));if(r.done)assert.deepEqual(r.done,{prize:prizeOf(t.name,t.streets.length),first:who==='a'})}
  assert.equal(book.found('a','Mari',t.ids[0],2e12),null)
  assert.equal(book.wear('a',k),true);assert.equal(book.worn('a'),k);assert.deepEqual(book.view('a').done,[[k,true]]);assert.deepEqual(book.view('b').done,[[k,false]])
  const b=book.board('b',k,false,3e12);assert.deepEqual(b.top.map(q=>q.name),['Mari','Juku']);assert.equal(b.mine.rank,2);assert.equal(b.first,'Mari')
  assert.equal(book.board('b',-1,true,3e12).top.length,0) // nothing this week
})
test('what was found is there after the server starts again',async()=>{
  const {mkdtempSync,rmSync}=await import('node:fs'),{join}=await import('node:path'),{tmpdir}=await import('node:os'),dir=mkdtempSync(join(tmpdir(),'explorer-')),file=join(dir,'g.sqlite')
  let book=explorerBook(file,map);book.found('a','Mari',map.towns[0].ids[3],1e12);book.close()
  book=explorerBook(file,map);assert.equal(book.view('a').n,1);assert.deepEqual(book.view('a').found,{0:[3]});book.close();rmSync(dir,{recursive:true,force:true})
})
