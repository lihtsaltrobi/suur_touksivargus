// B2227: the list of the rich against a real server, without a browser:
//   node dev/rich-check.mjs                  a player who has never been in the game since the server began stands in the list with the sum
//                                            that selling everything brings; the same at once after the server is started again
//   node dev/rich-check.mjs --seed g.sqlite  only fills a new database file with invented players and yesterday's list (pictures)
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {moneyStore,start} from '../server/money.mjs'
import {identities} from '../server/identity.mjs'
import {playerStore} from '../server/players.mjs'
import {autodStore} from '../server/autod.mjs'
import {estateStore} from '../server/estate.mjs'
import {piecesStore} from '../server/pieces.mjs'
import {rentStore} from '../server/rent.mjs'
import {investStore} from '../server/invest.mjs'
import {businessStore} from '../server/business.mjs'
import {fishBook} from '../server/fishing.mjs'
import {netWorth} from '../server/net-worth.mjs'
import {richStore,DAY} from '../server/rich.mjs'
import {catalogue,colors} from '../public/autod-rules.js'
import {rates,hall} from '../public/business-rules.js'
import {priceOf} from '../public/plugins/home/price-rules.js'

const {values:o}=parseArgs({options:{seed:{type:'string'}}})
const people=['Kaval Kapsas','Muhe Mari','Siimu Tõuks','Priit Porgand','Leida Lill','Uduke','Tuuli Torm','Raha-Raivo','Kullake','Ants Aeglane','Kiisu Miisu','Vana Volta','Hapukurk','Pikk Peeter','Lumehelbeke','Kohukesekunn',
  'Naabri Valve','Tigu Tiit','Põhjakonn','Saunamees','Viimane Rong','Suvekuu','Rosin','Kalamees Kalle','Must Kass','Pannkoogi-Paul']
const idOf=n=>'proov'+String(n).padStart(7,'0')
let keys=0
const key=()=>'rich-check-'+String(++keys).padStart(4,'0')

// The stores over one file; the money of days ago comes first, so that the list has something to compare with.
function seed(file){
  const now=Date.now(),was=now-DAY
  identities(file).close?.();playerStore(file).close()
  const money=moneyStore(file,{},true,{now:now-9*DAY}),pieces=piecesStore(file,money),homes=estateStore(file,money,pieces),cars=autodStore(file,money),fish=fishBook(file)
  const s={money,pieces,homes,cars,bourse:investStore(money,{now:was}),rents:rentStore(money,homes,pieces),firms:businessStore(money)}
  const db=new DatabaseSync(file),looks=playerStore(file),seen=n=>n===20?now-75*DAY:n%4===3?now-n*DAY/2:now-n*37*60e3
  const add=db.prepare('INSERT INTO player_ids(id,seen) VALUES (?,?)')
  people.forEach((name,n)=>{
    const who=idOf(n);add.run(who,seen(n))
    money.open(who,'tab-aaaaaaa1',was);money.adjust(who,Math.round(64000/(1+n*.55))+n*13,was)
    const r=k=>(n*7+k*5+n*n%11)
    looks.save([{uid:who,look:n%4,name,spot:null,profile:{model:n%2,skin:n%4,hair:r(1)%8,gear:r(2)%7,hairColor:r(3)%10,fit:[r(4)%11,1+r(5)%11,r(6)%5,1+r(7)%11,r(8)%5,1+r(9)%11],bag:r(2)%4,jewel:r(3)%4}}],now)
    if(n%2===0)money.bank(who,'tab-aaaaaaa1',1,{choose:['kalev','toomas','veski'][n%3]},was),money.bank(who,'tab-aaaaaaa1',2,{deposit:Math.round(money.state(who,was).cash*.4)},was)
    if(n<9&&n%3!==2)homes.buy(who,['paide','ehitajate'][n%2],was),pieces.buy(who,'cornersofa',key(),priceOf('cornersofa'),was)
    if(n%3===1)cars.buy(who,catalogue[n%Math.min(5,catalogue.length)].type,colors[n%colors.length],was,0,0,key())
    if(n%4===2)s.bourse.buyShare(who,'KRAAN',40+n,was,s.bourse.market.price('KRAAN'),'cash')
    if(n===0||n===5)s.firms.buy(who,{room:'city',x:hall.x,z:hall.z},{name:n?'Udu Rattad':'Kapsa Rent',colour:n%3,sign:'kilu',price:rates.price},key(),was)
    if(n%5===3)for(let k=0;k<6+n;k++)fish.add(who,name,'ahven',.4+k*.05,20+k,was)
    money.adjust(who,60+n*7,was,'cash','bourse',['taxi','farm','mob','desk','fishing','hitch','thief'][n%7])
  })
  const worth=netWorth(s),list=richStore(file,{everybody:money.everybody,worth,known:(who,t)=>{const p=looks.load(who,t);return p&&{...p,seen:Math.min(t,seen(+who.slice(5)))}},facts:()=>({work:[],cars:[],crafts:0})},{now:was})
  list.all(was);list.close()
  // What the day has brought and taken.
  people.forEach((name,n)=>{const d=[900,-400,2600,0,150,-1800,40,700][n%8];if(d)money.adjust(idOf(n),d<0?Math.max(d,-money.state(idOf(n),now).cash):d,now,'cash','bourse',d>0?['taxi','farm','mob','desk'][n%4]:'spent')})
  const right=new Map(people.map((_,n)=>[idOf(n),worth(idOf(n),Date.now())]))
  for(const q of [db,looks,fish,cars,money])q.close()
  return {right}
}

async function check(){
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs'),{inbox,serverPort}=await import('../tests/helpers/inbox.mjs')
  const dir=mkdtempSync(join(tmpdir(),'touks-rich-check-')),file=join(dir,'g.sqlite');let bad=0,server=null
  const say=(ok,text)=>{console.log((ok?'KORRAS ':'VIGA   ')+text);if(!ok)bad++}
  const stop=async()=>{if(server&&server.exitCode===null&&server.signalCode===null){const gone=once(server,'exit');server.kill('SIGKILL');await gone}}
  async function run(label,wait){
    const env={...process.env,GRAFFITI_DB:file,APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'};delete env.DEBUG
    server=spawn(process.execPath,['server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),windowsHide:true,env})
    const url='ws://127.0.0.1:'+await serverPort(server),s=new WebSocket(url),box=inbox(s),send=m=>s.send(JSON.stringify(m)),t0=Date.now()
    await box.next(m=>m.id);send({who:null,pos:{room:'city',x:5,y:0,z:5,a:0,look:0,name:'Vaataja'}});await box.next(m=>m.who)
    const rows=[];let v
    for(let n=0;;n++){await new Promise(r=>setTimeout(r,250));send({rikkad:{page:n}});v=(await box.next(m=>m.rikkad)).rikkad;if(!wait(v)&&Date.now()-t0<30000){n=-1;rows.length=0;continue}rows.push(...v.rows);if(n>=v.pages-1)break}
    const text=JSON.stringify(rows);s.terminate();await stop()
    return {v,rows,text,label}
  }
  try{
    const {right}=seed(file),made=Date.now(),of=q=>q.rows.find(r=>r.name===people[2]),want=right.get(idOf(2))
    const one=await run('esimene',v=>v.at>=made),a=of(one)
    say(!!a&&!a.on,people[2]+' ei ole mängus ja on edetabelis, koht '+a?.n+' (enne '+a?.was+')')
    say(a?.sum===want.total,'vara €'+a?.sum+', müük annaks €'+want.total+' · '+Object.entries(want.v).filter(q=>q[1]).map(q=>q.join(' ')).join(', '))
    say(one.rows.filter(r=>r.name!=='Vaataja').every(r=>right.get(idOf(people.indexOf(r.name)))?.total===r.sum),one.rows.length+' rida, kõigi summad klapivad')
    say(one.rows.some(r=>r.away&&r.name===people[20]),people[20]+' on 75 päeva eemal ja seisab joone all')
    say(![...right.keys()].some(k=>one.text.includes(k)),'ühtki tunnust vastuses ei ole')
    const two=await run('pärast taaskäivitust',()=>true),b=of(two)
    say(two.v.at===one.v.at,'pärast taaskäivitust sama number kohe, enne uut arvestust')
    say(b?.sum===a?.sum&&b.n===a.n&&b.was===a.was&&b.had===a.had&&b.story===a.story,'sama summa €'+b?.sum+', koht '+b?.n+', muutus '+(b?.sum-b?.had)+' ja sama lugu')
    console.log('„'+b?.story+'“')
  }finally{await stop();rmSync(dir,{recursive:true,force:true,maxRetries:5})}
  if(bad)process.exitCode=1
}
if(o.seed)seed(o.seed);else await check()
