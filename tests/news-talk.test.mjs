// B1834: the news talks: an edition's form and life, when one is told, what the server answers, and the tool that
// filters headlines and checks an edition. All dates here are fixed, so nothing fails when a real edition is over.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {problems,alive,age,dateAt,told,rows,turn,between,pickNews,recall,idOf,life,voices,clipName} from '../public/news-talk-rules.js'
import {newsEdition} from '../server/news-talk.mjs'
import {clean,read,leftOut,candidates,darkWord,personIn,overlap,copied,inspect,sweep,inside} from '../tools/news-talk.mjs'

const talk=(about,more={})=>({about,lines:[[0,'Näed, '+about+' on jälle platsis.'],[1,'Kes, kas '+about+'?'],[0,'No '+about+'.'],[1,'Selge, '+about+'.']],...more})
const edition=(date='2026-03-10',talks=[talk('lumi'),talk('kass'),talk('praam')])=>({date,talks})
const at=(d,h=12)=>Date.parse('2026-03-'+String(d).padStart(2,'0')+'T'+String(h).padStart(2,'0')+':00:00+02:00')

test('the form of an edition',()=>{
  assert.deepEqual(problems(edition()),[])
  for(const e of [null,[],'x',{},{date:'2026-03-10'},edition('2026-02-30'),edition('10.03.2026'),edition(undefined,[talk('a')]),edition(undefined,Array(6).fill(0).map((_,i)=>talk('x'+i)))])
    if(e!==null&&e?.talks?.length===3&&e.date==='2026-03-10')assert.fail();else assert.ok(problems(e).length,JSON.stringify(e)?.slice(0,60))
  const bad=lines=>problems(edition(undefined,[talk('a'),talk('b'),{about:'c',lines}])).length
  const good=[[0,'Tere!'],[1,'Tere.'],[0,'Kuidas läheb?'],[1,'Läheb.']]
  assert.equal(bad(good),0)
  assert.ok(bad(good.slice(0,3)));assert.ok(bad([...good,...good.slice(0,3)]));assert.ok(bad([good[0],good[0],good[2],good[3]]),'the two take turns')
  for(const w of ['väike algus.','Lõputa','Kell 12.','<b>Tere</b>.','Kaks  tühikut.','Pikk '+'jutt '.repeat(20)+'sai.',5,null])assert.ok(bad([[0,w],...good.slice(1)]),String(w))
  assert.ok(problems(edition(undefined,[talk('a'),talk('a'),talk('b')])).length,'one subject once')
  for(const m of [{days:0},{days:4},{days:1.5},{when:{hour:3}},{when:{season:['x']}}])assert.ok(problems(edition(undefined,[talk('a',m),talk('b'),talk('c')])).length,JSON.stringify(m))
})

test('a talk lives three days by the calendar of Tallinn, or fewer if it says so',()=>{
  assert.equal(life,3);assert.equal(dateAt(Date.parse('2026-03-09T22:30:00Z')),'2026-03-10')
  assert.equal(alive('2026-03-10',at(9,23)),false,'not before its day')
  for(const d of [10,11,12])assert.equal(alive('2026-03-10',at(d)),true)
  assert.equal(alive('2026-03-10',at(12,23)),true);assert.equal(alive('2026-03-10',at(13,0)),false)
  assert.equal(alive('2026-03-10',at(11),1),false);assert.equal(alive('2026-03-10',at(13),9),false)
  assert.equal(alive('rubbish',at(10)),false)
  assert.equal(age('2026-03-28',Date.parse('2026-03-30T00:30:00+03:00')),2,'over the change to summer time')
})

test('any pair tells it in voices of its own',()=>{
  const t=talk('lumi')
  for(const [pair,[a,b]] of Object.entries(voices)){
    const o=told(t,pair);assert.deepEqual(o.lines.map(l=>l[0]),[a,b,a,b]);assert.equal(o.id,idOf(t));assert.equal(o.news,true)
    assert.deepEqual(o.clips,o.lines.map(([g,w])=>clipName(g,w)))
  }
  const r=rows(edition()),ids=new Set(r.map(q=>q.id));assert.equal(ids.size,r.length)
  for(const p in voices)for(const q of edition().talks)for(const c of told(q,p).clips)assert.ok(ids.has(c),'every clip has its row')
  for(const q of r){assert.match(q.id,/^n[0-9a-z]{6,12}$/);assert.equal(q.speaker,'news-talk:'+q.voice)}
})

test('once in every few talks, never twice, never an old one',()=>{
  assert.equal(turn(between-1,0),false);assert.equal(turn(between,.4),true);assert.equal(turn(between,.6),false)
  let since=0,news=0;for(let i=0;i<4000;i++){if(turn(since,(i*0.618)%1)){news++;since=0}else since++}
  assert.ok(news>600&&news<1000,news+' of 4000')
  const e=edition(),o={ms:at(10),season:'winter',heard:[]},seen=[]
  for(let i=0;i<3;i++){const t=pickNews(e,'mw',{...o,heard:seen,roll:.99});assert.ok(t);assert.ok(!seen.includes(t.id));seen.push(t.id)}
  assert.equal(pickNews(e,'mw',{...o,heard:seen}),null,'all heard: the usual talks')
  assert.equal(pickNews(e,'mw',{...o,ms:at(13)}),null,'over');assert.equal(pickNews(e,'mw',{...o,ms:at(9)}),null)
  assert.equal(pickNews(null,'mw',o),null);assert.equal(pickNews(e,null,o),null)
  const near=[told(e.talks[0],'mm'),told(e.talks[1],'ww')];assert.equal(pickNews(e,'mw',{...o,near,roll:0}).about,'praam','not what they tell next door')
  const w=edition(undefined,[talk('lumi',{when:{season:['winter']}}),talk('kass',{days:1}),talk('praam')])
  assert.equal(pickNews(w,'mm',{...o,ms:at(11),season:'summer',roll:0}).about,'praam')
  assert.deepEqual(recall('abcd123,<x>,abcd123,ffff,'),['abcd123','ffff']);assert.deepEqual(recall(null),[])
  assert.equal(recall(Array.from({length:90},(_,i)=>'aaaa'+i).join(',')).length,60)
})

test('the server: the newest live edition, the one before a broken one, or nothing',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'news-')),put=(n,s)=>writeFileSync(join(dir,n),typeof s==='string'?s:JSON.stringify(s)),ask=async ms=>JSON.parse(await newsEdition(dir,0)(ms))
  assert.equal(await ask(at(10)),null);assert.equal(JSON.parse(await newsEdition(join(dir,'none'),0)(at(10))),null)
  put('2026-03-10.json',edition());assert.equal((await ask(at(10))).date,'2026-03-10')
  put('2026-03-11.json','{broken');assert.equal((await ask(at(11))).date,'2026-03-10')
  put('2026-03-11.json',{...edition('2026-03-12')});assert.equal((await ask(at(11))).date,'2026-03-10','a file under another date')
  put('2026-03-11.json',edition('2026-03-11'));assert.equal((await ask(at(11))).date,'2026-03-11')
  put('2026-03-20.json',edition('2026-03-20'));assert.equal((await ask(at(11))).date,'2026-03-11','not one of days to come')
  put('notes.json',edition());assert.equal(await ask(at(14)),null,'all over')
  const kept=newsEdition(dir,60000);assert.notEqual(await kept(at(11)),'null');assert.notEqual(await kept(at(11)+30000),'null');assert.equal(await kept(at(14)),'null')
})

const now=at(10),q=(title,more={})=>({title,link:'https://www.err.ee/1/x',at:now-3600e3,category:'Eesti',about:'',...more})
test('the filter: harmless subjects stay',()=>{
  for(const t of ['Homme sajab üle Eesti vihma','Praam Muhusse sõidab taas tihedamini','Kohvi hind langes kevadel','Karu ärkas metsas talveunest','Tartus avati uus trammimuuseum'])assert.equal(leftOut(q(t),now),null,t)
  assert.equal(leftOut(q('Pärnu võitis kohtumise viimasel sekundil',{link:'https://sport.err.ee/1/x'}),now),null)
  assert.equal(leftOut(q('Teadlased leidsid jõulupuudelt uue mardika',{link:'https://novaator.err.ee/1/x'}),now),null)
})
test('the filter: sad, quarrelsome and private ones go',()=>{
  for(const [t,why] of [['Suri tuntud kalamees','death'],['Buss sõitis kraavi, kaks sai vigastada','accident'],['Politsei otsib varastatud praami','crime'],['Gripp levib lasteaedades','illness'],['Sõda mõjutab leiva hinda','war'],['Erakond lubab odavamat piima','politics'],['Riigikogu arutab maanteede eelarvet','politics']])assert.equal(leftOut(q(t),now),why,t)
  assert.equal(leftOut(q('Kohvi hind langes',{about:'Üks inimene hukkus.'}),now),'death','what is under the headline counts too')
  for(const t of ['Juhan Tammsalu ostis uue praami','Tammsalu: praam on hea'])assert.equal(leftOut(q(t),now),'a person',t)
  assert.equal(leftOut(q('Tippu tõusis noor Tammsalu',{link:'https://sport.err.ee/1/x'}),now),'a person')
  assert.equal(leftOut(q('Eesti metsas kasvab suur kuusk',{about:'Kuuse leidis Juhan Tammsalu.'}),now),'a person','a private person below the headline')
  assert.equal(leftOut(q('Mida ma metsast arvan',{category:'Arvamus'}),now),'a programme or an opinion');assert.equal(leftOut(q('Päevakaja (12:00)'),now),'a programme or an opinion')
  assert.equal(leftOut(q('Ettevõte sai uue juhi'),now),'no topic')
  assert.equal(leftOut(q('Homme sajab vihma',{at:now-3*86400e3}),now),'old');assert.equal(leftOut(q('Homme sajab vihma',{at:now+86400e3}),now),'old')
  for(const w of ['Kohtume homme','Surisev kohvimasin','See oli etapp','Korjame marju','Varastel aegadel','Vähim neist'])assert.equal(darkWord(w),null,w)
})
test('the filter: names and places',()=>{
  for(const t of ['Tallinna Loomaaed sai karu','Las Vegas on kaugel','Ida-Virumaal sadas'])assert.ok(!personIn(t)||t.startsWith('Tallinna L'),t)
  for(const t of ['eile võitis Pille Kask turniiri','Jan van Kask mängis'])assert.ok(personIn(t),t)
})

test('a feed is only text: marks, control signs and other hosts are dropped',()=>{
  const item=(t,l,d='')=>`<item><title>${t}</title><link>${l}</link><pubDate>Tue, 10 Mar 2026 09:00:00 +0200</pubDate><description>${d}</description><category>Ilm</category></item>`
  const xml='<rss>'+item('<![CDATA[<b>Sajab</b>\u001b[31m &amp; paistab]]>','https://www.err.ee/1/a')+item('Kuri','https://err.ee.example.com/x')+item('Kuri','javascript:alert(1)')+item('Kuri','http://www.err.ee/x')+item('&lt;script&gt;alert(1)&lt;/script&gt;Tuul','https://www.err.ee/1/b')+'</rss>'
  const got=read(xml);assert.deepEqual(got.map(g=>g.link),['https://www.err.ee/1/a','https://www.err.ee/1/b'])
  assert.equal(got[0].title,'Sajab [31m & paistab');assert.doesNotMatch(got[1].title,/[<>]/)
  assert.equal(clean('x'.repeat(900)).length,200);assert.equal(clean('&#27;&#x202e;a'),'a');assert.deepEqual(read('no feed at all'),[])
  const c=candidates([q('Homme sajab vihma'),q('Homme sajab vihma'),q('Suri kalamees')],now);assert.equal(c.length,1)
  assert.deepEqual(Object.keys(c[0]),['topic','title','link','time'],'only the headline, the link and the time are kept')
})

test('the check: copied words, names, brands, days',()=>{
  const head='Praam Muhusse sõidab kevadel taas palju tihedamini'
  assert.ok(copied(overlap('Kuuled, praam Muhusse sõidab kevadel jälle.',head)));assert.ok(!copied(overlap('Muhu praamil saab varsti kiiremini kohvi.',head)))
  assert.ok(copied(overlap('Tihedamini sõidab praam taas, palju Muhusse kevadel.',head)),'the same words in another order')
  const one=(line,more)=>inspect(edition(undefined,[{about:'c',lines:[[0,line],[1,'Tõesti?'],[0,'Tõesti.'],[1,'Olgu siis.']],...more},talk('lumi'),talk('kass')]),{heads:[head],now})
  assert.deepEqual(one('Kuulsid, et Pärnus ja Ida-Virumaal paistis päike?'),[])
  assert.match(one('Praam Muhusse sõidab kevadel jälle.')[0],/headline/)
  assert.match(one('Kuulsin seda naabri Tammsalu käest.')[0],/name/);assert.match(one('Jaan rääkis mulle.')[0],/name/)
  assert.match(one('Ostsin seda rimi letist.')[0],/brand/);assert.match(one('Kes seal suri?')[0],/death/)
  assert.match(one('Homme sajab.')[0],/day/);assert.deepEqual(one('Homme sajab.',{days:1}),[])
  assert.match(inspect(edition(),{now:at(13)})[0],/over/);assert.match(inspect(edition(),{now:at(8)})[0],/ahead/);assert.match(inspect(edition(),{now,name:'x.json'})[0],/named/)
})

test('the readers’ list: a gone edition takes its rows and clips along, others’ rows stay as they are',()=>{
  const other={id:'abc1234',text:'Tere!',speaker:'news:m',voice:'m',file:'public/news.js:1'},old=rows(edition()),fresh=edition('2026-03-13',[talk('tuul'),talk('kass'),talk('laev')])
  const o=sweep([other,...old],[fresh])
  assert.deepEqual(o.lines[0],other);assert.equal(o.lines.length,1+rows(fresh).length)
  const live=new Set(rows(fresh).map(r=>r.id));assert.ok(o.gone.length&&o.gone.every(id=>!live.has(id)&&id!==other.id));assert.equal(o.gone.length,old.filter(r=>!live.has(r.id)).length)
  assert.deepEqual(sweep([other,...old],[]).lines,[other]);assert.ok(inside(fileURLToPath(new URL('../public/x.json',import.meta.url))));assert.ok(!inside(tmpdir()))
})

test('the editions in the repo are whole, named by their date and have their rows on the list',()=>{
  const dir=new URL('../public/news-talk/',import.meta.url),lines=new Map(JSON.parse(readFileSync(new URL('../voice/lines.json',import.meta.url),'utf8')).map(r=>[r.id,r]))
  let names=[];try{names=readdirSync(dir).filter(n=>n.endsWith('.json'))}catch{}
  for(const n of names){
    const e=JSON.parse(readFileSync(new URL(n,dir),'utf8'))
    assert.deepEqual(inspect(e,{now:Date.parse(e.date+'T12:00:00Z'),name:n}),[],n)
    for(const r of rows(e))assert.equal(lines.get(r.id)?.text,r.text,r.id)
  }
})
