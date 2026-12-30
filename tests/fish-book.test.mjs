// B2105: the book of fish: whoever had caught fish keeps every one, the server writes down what it lands, the museum sells and pays.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import * as N from '../public/nature-rules.js'
import * as F from '../public/fish-rules.js'
import {names,kinds,places,law} from '../public/fish-book-rules.js'
import {natureBook,natureDesk} from '../server/nature.mjs'
import {fishBook,fishery} from '../server/fishing.mjs'
import {fishing} from '../server/msg/fishing.mjs'
import {scoreBook} from '../server/scores.mjs'

const till=()=>{const had=new Set(),log=[];return {log,fee:(u,n,now,why)=>{log.push([-n,why]);return {money:0}},once:(u,key,n,now,why)=>{if(had.has(u+key))return null;had.add(u+key);log.push([n,why]);return {n,state:{money:n}}}}}
const at={h:13,season:'summer',rain:0,cloud:.2,wind:.4,day:715}

test('an old store: every catch and record stands in the new book, the book is theirs, and a second start adds nothing',()=>{
  const dir=mkdtempSync(join(tmpdir(),'fish-')),file=join(dir,'g.sqlite')
  try{
    // As the server before B2105 left it: the table of fish, the birds' tables, nothing of a fish in them.
    const old=new DatabaseSync(file)
    old.exec(`CREATE TABLE fish(who TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL, kg REAL NOT NULL, cm REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,kind));
      CREATE INDEX fish_kg ON fish(kind,kg DESC);
      CREATE TABLE nature_seen(who TEXT NOT NULL, book TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,book,kind));
      CREATE TABLE nature_have(who TEXT NOT NULL, book TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,book,what))`)
    const first=['särg','ahven','linask','haug','karpkala','latikas','koha','säinas','luts','räim','tuulehaug','meriforell','lest','ümarmudil'],put=old.prepare('INSERT INTO fish VALUES (?,?,?,?,?,?,?)')
    first.forEach((k,i)=>put.run('mari',k,'Mari',i+1,1+i/10,40+i,1000+i));put.run('juri','haug','Jüri',3,8.8,105,500)
    old.prepare('INSERT INTO nature_seen VALUES (?,?,?,?,?)').run('juri','bird','tuvi',2,400);old.close()
    for(let start=0;start<2;start++){
      const catches=fishBook(file),store=natureBook(file),m=store.view('mari','fish'),j=store.view('juri','fish')
      assert.ok(m.own&&j.own);assert.deepEqual(Object.keys(m.seen).sort(),[...first].sort());first.forEach((k,i)=>assert.deepEqual(m.seen[k],{n:i+1,at:1000+i}))
      assert.deepEqual(j.seen,{haug:{n:3,at:500}});assert.ok(!store.view('kati','fish').own);assert.deepEqual(store.view('juri','bird').seen.tuvi,{n:2,at:400});assert.ok(!store.view('juri','bird').own)
      const v=catches.view('mari');assert.equal(Object.keys(v.mine).length,14);assert.equal(v.mine['ümarmudil'].kg,2.3);assert.equal(v.lead.haug.name,'Jüri')
      // Landed by a server that does not know of the book yet, while both run: there at the next start, but the book is no gift any more.
      if(start){catches.add('juri','Jüri','silm',.08,35,9000);catches.add('kati','Kati','silm',.07,34,9000)}
      catches.close();store.close()
    }
    // The steps they had reached already wait at the museum: 14 of 30 kinds are past the first.
    const store=natureBook(file);assert.equal(store.view('juri','fish').seen.silm.n,1);assert.deepEqual([store.view('kati','fish').seen.silm.n,store.view('kati','fish').own],[1,false])
    const money=till(),d=natureDesk({store,here:()=>at,money}),r=d.desk({uid:'mari',room:'meremuuseum'},{book:'fish',what:'prize'},1e6);assert.equal(r.got,'prize');assert.equal(r.pay,25);store.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('what is landed is written down, also what goes back, without money of its own',()=>{
  const store=natureBook(),money=till(),sent=[],me={},p={uid:'a',name:'Mari',id:1,room:'city',x:F.spots.ahja.x,z:F.spots.ahja.z},purse=[]
  const w={nature:natureDesk({store,here:()=>at,money}),fishery:fishery({book:fishBook(),here:()=>at,open:true}),peers:new Map([[me,p]]),send:(s,m)=>sent.push(m),all(){},scores:scoreBook(),money:{earn:(u,d,now,why)=>{purse.push([d,why]);return {money:d}}}}
  let now=1e6;const c={},say=o=>{now+=2500;fishing.fish({fish:o},{s:me,p,now,c,w})},fish=()=>sent.filter(m=>m.fish).at(-1).fish
  const land=(name,kg)=>{say({o:'wish',name,kg});const q=F.target(F.spots.ahja,p,0,.5);say({o:'cast',at:[q.x,q.z]});now=fish().cast.bite+200-2500;say({o:'strike'});if(fish().fight){now+=25000;say({o:'land'})}return fish().got}
  let g=land('harjus',.7);assert.equal(g.back,'Kaitsealune liik, läheb tagasi');assert.equal(g.pay,0);assert.deepEqual(g.kinds,[1,30]);assert.ok(sent.some(m=>m.nature?.saw?.first&&m.nature.saw.lead))
  g=land('jõeforell',.1);assert.equal(g.back,'Alammõõt on 36 cm');assert.deepEqual(g.kinds,[2,30])
  g=land('jõeforell',1);assert.ok(!g.back&&g.pay>0&&!g.kinds&&g.first,'its first record');assert.deepEqual(store.view('a','fish').seen['jõeforell'].n,2)
  assert.deepEqual(purse,[[g.pay,'fishing']]);const t=land('turb',1.2);assert.deepEqual([t.kinds,t.first],[[3,30],true],'a kept one is new in the book as well');assert.equal(purse.length,2);assert.deepEqual(money.log,[],'the book adds no money to a catch');assert.ok(!store.view('a','fish').own);assert.deepEqual(Object.keys(w.fishery.book('a').mine),['jõeforell','turb'])
  assert.deepEqual(w.nature.see(p,{book:'fish',kind:'haug',at:'haug@tiik'},now),[],'a page cannot say it saw a fish')
})
test('the museum: the book, hints only for what one has not caught, the prizes, all kinds',()=>{
  const store=natureBook(),money=till(),d=natureDesk({store,here:()=>at,money,random:()=>0}),p={uid:'a',name:'Mari',room:'meremuuseum'},ask=(what,o={})=>d.desk({...p,...o},{book:'fish',what},1e6)
  assert.ok(ask('book',{room:'linnuselts'}).error);assert.equal(ask('book').got,'book');assert.ok(ask('book').error)
  for(const n of names.slice(0,28))d.note(p,'fish',n,1e6)
  const told=[ask('hint').kind,ask('hint').kind];assert.deepEqual(told.sort(),names.slice(28).sort());assert.match(ask('hint').error,/püüda/)
  assert.equal(ask('prize').pay,25);assert.equal(ask('prize').pay,60);assert.ok(ask('prize').error);for(const n of names.slice(28))d.note(p,'fish',n,1e6);const r=ask('prize');assert.equal(r.pay,250);assert.ok(r.all)
  assert.ok(money.log.every(([n,why])=>n>0?why==='nature':why==='shop'));assert.equal(d.note(p,'fish','kummik',1),null);assert.equal(d.note({room:'city'},'fish','haug',1),null)
})
test('every kind has its words, its picture and a water, and the hint names one where it lives',()=>{
  const towns={tiik:/Šnelli/,meri:/Linnahall/,jogi:/Tartu/,peipsi:/Mustvee/,vorts:/Valma/,parnu:/Sindi/,narva:/Narva/,haapsalu:/Haapsalu/,sorve:/Sõrve/,ahja:/Taevasko/,nikerjarv:/Nikerjärv/,kasmu:/Käsmu/}
  assert.equal(new Set(names.map(n=>kinds[n].latin)).size,names.length);assert.equal(new Set(names.map(n=>kinds[n].pic)).size,names.length)
  for(const n of names){
    const k=kinds[n];assert.match(k.pic,/^[a-z]+$/);assert.ok(k.seasons.length&&k.say.length>20&&k.when.length>4,n)
    for(const [id,re] of Object.entries(towns))if(re.test(k.where))assert.ok(F.kinds[n].in[id],n+' is told to live at '+id)
    assert.ok(Object.entries(towns).some(([,re])=>re.test(k.where)),n);assert.ok(N.hintText('fish',n).length<190,n)
    const f=new URL('../public/fish/'+k.pic+'.webp',import.meta.url);assert.ok(existsSync(f)&&statSync(f).size>600,k.pic)
  }
  assert.equal(places.length,F.names.reduce((s,n)=>s+Object.keys(F.kinds[n].in).length,0))
})
test('the page of a kind says the law, what is the same once',()=>{
  assert.deepEqual(law('säga'),['Kaitsealune liik, läheb alati tagasi vette.']);assert.deepEqual(law('särg'),[]);assert.deepEqual(law('luts'),['Alammõõt 40 cm.','Püügikeeld 10. jaanuarist 10. veebruarini: Peipsi.'])
  assert.deepEqual(law('lõhe'),['Püük keelatud: Pärnu jõgi.','Alammõõt 60 cm: Narva jõgi, meri.','Püügikeeld 1. septembrist 30. novembrini: Narva jõgi.'])
  for(const n of names)assert.ok(law(n).length<8&&law(n).every(t=>t.length<130),n+law(n).join())
})
test('the message field is known already, and the museum is a room of its own',()=>{
  const s=readFileSync(new URL('../server/msg/position.mjs',import.meta.url),'utf8');assert.match(s,/natureRooms/);assert.equal(N.books.fish.room,'meremuuseum');assert.ok(N.books.bird.room!==N.books.fish.room)
})
