import test from 'node:test'
import assert from 'node:assert/strict'
import {phaseOf,weekOf,tally,cost,platforms,parties,rules,canVote,canCampaign} from '../public/election-rules.js'
import {parties as names} from '../public/parody-names.js'
import {parties as adverts} from '../public/photo-rules.js'
import {policy,price} from '../public/policy.js'
import {priceOf,buy,shopOf} from '../public/shop-rules.js'
import {busAt} from '../public/canvass-rules.js'
import {electionBoard} from '../server/election.mjs'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join as joinPath} from 'node:path'

const T=s=>Date.parse(s)
test('one list of made-up parties, each with a platform', () => {
  assert.equal(parties,names);assert.equal(adverts,names)
  assert.deepEqual(Object.keys(platforms).sort(),parties.map(q=>q.id).sort())
})

test('the week runs in Tallinn time: campaign, voting until Sunday 20:00, result', () => {
  assert.equal(phaseOf(T('2026-12-14T00:00:00+02:00')).phase,'campaign')
  assert.equal(phaseOf(T('2026-12-13T23:59:00+02:00')).week,'2026-W50')
  assert.equal(phaseOf(T('2026-12-14T00:00:00+02:00')).week,'2026-W51')
  assert.equal(phaseOf(T('2026-12-19T23:59:00+02:00')).phase,'campaign')
  const sun=phaseOf(T('2026-12-20T10:00:00+02:00'))
  assert.equal(sun.phase,'voting');assert.equal(sun.ends,T('2026-12-20T20:00:00+02:00'))
  assert.ok(canVote(sun)&&!canCampaign(sun))
  const after=phaseOf(T('2026-12-20T20:00:00+02:00'))
  assert.equal(after.phase,'result');assert.ok(!canVote(after))
  assert.equal(weekOf(T('2027-01-01T12:00:00+02:00')),'2026-W53') // a Friday in 2026's 53rd week
  assert.equal(weekOf(T('2027-01-04T00:00:00+02:00')),'2027-W01')
  assert.equal(phaseOf(T('2026-06-28T20:30:00+03:00')).phase,'result') // summer time
  assert.equal(phaseOf(T('2026-12-14T20:30:00Z')).day,'2026-12-14')
})

test('tally: votes outweigh leaflets, ties are settled the same way for everyone', () => {
  const t=tally([{party:'kass'},{party:'kass'},{party:'tousk'},{party:'nope'}],[{party:'tousk',n:5},{party:'ratas',n:4}],'2026-W51')
  assert.equal(t.winner,'kass')
  const of=id=>t.rows.find(r=>r.id===id)
  assert.deepEqual([of('kass').points,of('tousk').points,of('ratas').points,of('seapraad').points],[20,15,4,0])
  assert.equal(of('kass').share,51.3)
  assert.equal(tally([],[],'2026-W51').winner,null)
  // Equal points: more votes wins; a full tie depends only on the week.
  assert.equal(tally([{party:'seapraad'}],[{party:'ratas',n:10}],'w').winner,'seapraad')
  const tie=w=>tally([{party:'kass'},{party:'ratas'}],[],w).winner
  assert.equal(tie('2026-W51'),tie('2026-W51'))
  assert.ok(new Set(['2026-W50','2026-W51','2026-W52','2026-W53'].map(tie)).size>1)
})

test('policy effects change real prices', () => {
  assert.equal(cost(null,'drink',2),2)
  assert.equal(cost('tousk','drink',2),1);assert.equal(cost('tousk','wash',4),6);assert.equal(cost('tousk','plot',50),50)
  assert.equal(cost('seapraad','food',8),6);assert.equal(cost('seapraad','drink',4),5)
  assert.equal(cost('kass','plot',50),30);assert.equal(cost('ratas','wash',4),0);assert.equal(cost('ratas','plot',50),60)
  const kribu=shopOf('kribu'),coffee=kribu.menu.find(i=>i.id==='kohv'),milk=kribu.menu.find(i=>i.id==='piim')
  try{
    policy.party='tousk'
    assert.equal(price('drink',2),1);assert.equal(priceOf(coffee),1);assert.equal(priceOf(milk),2)
    const stats={money:10,health:50}
    assert.ok(buy(stats,kribu,'kohv').ok);assert.equal(stats.money,9)
    policy.party='seapraad'
    assert.equal(priceOf(kribu.menu.find(i=>i.id==='kilusai')),2)
  }finally{policy.party=null}
  assert.equal(priceOf(coffee),2)
})

test('server: one party per identity switched once a week, one vote, capped leaflets, one result', () => {
  const db=electionBoard(),wed=T('2026-12-16T12:00:00+02:00'),sq=busAt(wed).square
  const a={uid:'ann_________',name:'Ann',room:'city',x:sq.x,z:sq.z},b={uid:'bob_________',name:'Bob',room:'city',x:0,z:0}
  assert.equal(db.join({name:''},'kass',wed),'Pick a name first')
  assert.equal(db.join(a,'nope',wed),'Unknown party')
  assert.equal(db.join(a,'kass',wed),null)
  assert.equal(db.join(a,'kass',wed),'Already a member')
  assert.equal(db.join(a,'tousk',wed),null)
  assert.equal(db.join({...a,name:'Annike'},'kass',wed),'Once a week') // a rename is the same identity
  assert.equal(db.join({name:'Ann'},'kass',wed),'Not signed in')
  assert.equal(db.view(a,wed).me.canSwitch,false)
  assert.equal(db.join(a,'kass',wed+7*864e5),null) // next week
  assert.equal(db.join(a,'tousk',wed+7*864e5),'Once a week')
  assert.equal(db.join(a,'kass',wed+14*864e5),'Already a member')
  // Leaflets: at the bus, up to the daily cap.
  assert.equal(db.campaign(b,wed),'Join a party first')
  db.join(b,'ratas',wed)
  assert.equal(db.campaign(b,wed),'Go to the campaign bus')
  for(let i=0;i<rules.perDay;i++)assert.equal(db.campaign(a,wed),null)
  assert.equal(db.campaign(a,wed),'Enough for today')
  assert.equal(db.view(a,wed).me.today,rules.perDay)
  assert.equal(db.view(a,wed).live.find(r=>r.id==='kass').acts,rules.perDay)
  // Votes: once per identity, whatever name it shows.
  assert.equal(db.vote(a,'ratas',wed),null)
  assert.equal(db.vote({...a,name:'Mari2'},'kass',wed),'Already voted')
  assert.equal(db.vote(b,'ratas',wed),null)
  assert.equal(db.view(a,wed).me.voted,'ratas')
  // Sunday: voting but no campaigning; after 20:00 the server counts once.
  const sun=T('2026-12-20T12:00:00+02:00'),late=T('2026-12-20T20:01:00+02:00')
  assert.equal(db.campaign({...a,x:busAt(sun).square.x,z:busAt(sun).square.z},sun),'Campaign over')
  assert.equal(db.tick(sun),false)
  assert.equal(db.tick(late),true);assert.equal(db.tick(late+60000),false)
  assert.equal(db.vote({uid:'cid_________',name:'Cid'},'kass',late),'Voting closed')
  const v=db.view(b,late)
  assert.equal(v.policy,'ratas');assert.equal(v.last.winner,'ratas');assert.equal(v.closed,true)
  assert.equal(v.last.rows.find(r=>r.id==='kass').acts,rules.perDay)
  // A forced count closes the week early (test servers only).
  const next=T('2026-12-22T12:00:00+02:00')
  db.vote(a,'kass',next);assert.equal(db.force(next),true)
  assert.equal(db.vote(b,'kass',next),'Voting closed')
  assert.equal(db.view(a,next).policy,'kass')
  db.close()
})

test('B1368: one identity votes once under three names; another identity votes; old name rows are adopted once', () => {
  const sun=T('2026-12-20T12:00:00+02:00'),tmp=mkdtempSync(joinPath(tmpdir(),'touks-vote-')),path=joinPath(tmp,'g.sqlite')
  try{
    let db=electionBoard(path)
    const mari={uid:'mari________',name:'Mari'}
    assert.equal(db.vote(mari,'kass',sun),null)
    for(const name of ['Mari2','Mari3'])assert.equal(db.vote({...mari,name},'kass',sun),'Already voted')
    assert.equal(db.vote({uid:'juku________',name:'Mari'},'ratas',sun),null) // a name is not an identity
    // Rows from before B1368 were keyed by the lower-cased name; the database survives a restart.
    db.close()
    const raw=new DatabaseSync(path)
    raw.prepare('INSERT INTO election_votes(week,who,party) VALUES (?,?,?)').run(phaseOf(sun).week,'olev','tousk')
    raw.close()
    db=electionBoard(path)
    assert.equal(db.view(mari,sun).me.voted,'kass')
    const olev={uid:'olev________',name:'Olev'}
    assert.equal(db.vote(olev,'kass',sun),'Already voted') // adopts the old vote
    assert.equal(db.view({...olev,name:'Renamed'},sun).me.voted,'tousk')
    assert.equal(db.vote({uid:'other_______',name:'Olev'},'kass',sun),null,'adopted once: later players named Olev are their own')
    db.close()
  }finally{rmSync(tmp,{recursive:true,force:true})}
})
