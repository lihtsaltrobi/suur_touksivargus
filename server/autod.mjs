// B2066: cars of one's own (public/autod-rules.js), per player identity in the graffiti database file. A purchase is the
// server's own debit (money.adjust, from the pocket or by card from the account); refused, nothing is written. The cars
// stand in the city as ordinary rides with an 'own-' id: the message handler (server/msg/autod.mjs) brings one to the
// street and takes back the one standing there before, so a car is never in two places.
// B2069: helicopters and boats too, in a table of their own: the release before this one lists every row of autod as a car and
// would put a ride of an unknown kind on the street, and with it no change of the city's state would be valid any more.
import {DatabaseSync} from 'node:sqlite'
import {migrate,hasColumn} from './migrate.mjs'
import {setsOf,cost} from '../public/tyre-rules.js' // B2291
import {goods,byType,kindOf,most,mostCrafts,ownId,validColor,delivery,recovery,sellFor,garageOf,upgradeCost,freeBay} from '../public/autod-rules.js'

export function autodStore(path=':memory:',money){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'autod',[`
    CREATE TABLE IF NOT EXISTS autod(id TEXT PRIMARY KEY, who TEXT NOT NULL, type TEXT NOT NULL, color INTEGER NOT NULL, price INTEGER NOT NULL, made INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS autod_who ON autod(who)`,
    // B2073: the bay of the garage a car stands in (null: not in the garage), and the garage each identity owns.
    db=>{if(!db.prepare('PRAGMA table_info(autod)').all().some(c=>c.name==='bay'))db.exec('ALTER TABLE autod ADD COLUMN bay INTEGER')},
    `CREATE TABLE IF NOT EXISTS autod_garage(who TEXT PRIMARY KEY, bays INTEGER NOT NULL, made INTEGER NOT NULL)`,
    // B2069: the helicopters and boats, with the place each was last left at (null: nowhere yet, or it was a wreck); and buy, the
    // page's name for one purchase, so a purchase said twice is made once.
    `CREATE TABLE IF NOT EXISTS autod_craft(id TEXT PRIMARY KEY, who TEXT NOT NULL, type TEXT NOT NULL, color INTEGER NOT NULL, price INTEGER NOT NULL, made INTEGER NOT NULL, buy TEXT, x REAL, y REAL, z REAL, a REAL);
    CREATE INDEX IF NOT EXISTS autod_craft_who ON autod_craft(who)`,
    db=>{if(!hasColumn(db,'autod','buy'))db.exec('ALTER TABLE autod ADD COLUMN buy TEXT')},
    // B2079: the place on a yacht a helicopter stands at (JSON {id,x,y,z,a}); x, y, z, a stay where in the world that was.
    db=>{if(!hasColumn(db,'autod_craft','ship'))db.exec('ALTER TABLE autod_craft ADD COLUMN ship TEXT')},
    // B2074: the garage of a luxury home: place, the home's id, and slot, the bay there. bay stays the garage at the square: a release
    // from before this one shows a car in a home as one that waits to be brought, and brings it.
    db=>{if(!hasColumn(db,'autod','place'))db.exec('ALTER TABLE autod ADD COLUMN place TEXT');if(!hasColumn(db,'autod','slot'))db.exec('ALTER TABLE autod ADD COLUMN slot INTEGER')},
    // B2291: the tyres on it (null: those it came with), the sets it has had, and the song: null none yet, 1 on, 0 off.
    db=>{for(const [n,t] of [['tyre','TEXT'],['sets','TEXT'],['song','INTEGER']])if(!hasColumn(db,'autod',n))db.exec('ALTER TABLE autod ADD COLUMN '+n+' '+t)}])
  const mine=db.prepare('SELECT id,type,color,price,made,bay,place,slot FROM autod WHERE who=? AND type<>\'Rig\' ORDER BY made')
  const one=db.prepare('SELECT id,who,type,color,price,bay,place,slot,tyre,sets,song FROM autod WHERE id=? AND type<>\'Rig\'')
  const count=db.prepare('SELECT COUNT(*) n FROM autod WHERE who=? AND type<>\'Rig\'')
  const drop=db.prepare('DELETE FROM autod WHERE id=?')
  const crafts=db.prepare('SELECT id,type,color,price,made,x,y,z,a,ship FROM autod_craft WHERE who=? ORDER BY made'),craft=db.prepare('SELECT * FROM autod_craft WHERE id=?')
  const crew=db.prepare('SELECT COUNT(*) n FROM autod_craft WHERE who=?'),dropCraft=db.prepare('DELETE FROM autod_craft WHERE id=?')
  const placed=db.prepare('UPDATE autod_craft SET x=?,y=?,z=?,a=?,ship=? WHERE id=?')
  const adds=['autod','autod_craft'].map(t=>db.prepare('INSERT INTO '+t+'(id,who,type,color,price,made,buy) VALUES (?,?,?,?,?,?,?)'))
  const bought=['autod','autod_craft'].map(t=>db.prepare('SELECT id FROM '+t+' WHERE who=? AND buy=?'))
  const setBay=db.prepare('UPDATE autod SET bay=?,place=?,slot=? WHERE id=?')
  const firstTyre=db.prepare('UPDATE autod SET tyre=?,sets=? WHERE id=?')
  const setTyre=db.prepare('UPDATE autod SET tyre=?,sets=?,song=1 WHERE id=?'),setSong=db.prepare('UPDATE autod SET song=? WHERE id=?')
  const garage=db.prepare('SELECT bays FROM autod_garage WHERE who=?')
  const putGarage=db.prepare('INSERT INTO autod_garage(who,bays,made) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET bays=excluded.bays')
  const taken=who=>mine.all(who).filter(c=>c.bay!=null).map(c=>c.bay)
  // B2115: a haulier's own lorry is a row here too, but no garage, street or shop of the cars knows it: it stands and is sold by the
  // rules of the long hauls (server/haul.mjs), which keeps the rest of it.
  const rig=db.prepare("SELECT id,color,price,made FROM autod WHERE who=? AND type='Rig'"),noRig=db.prepare("DELETE FROM autod WHERE who=? AND type='Rig'"),paintRig=db.prepare('UPDATE autod SET color=? WHERE id=?')
  let seq=0
  return {
    lorry:who=>who?rig.get(who)||null:null,
    // The list made to say what the haulier's book says: o {color, price}, null for none.
    keepLorry(who,o,now){
      const was=rig.get(who)
      if(!o){if(was)noRig.run(who);return}
      if(!was)adds[0].run(ownId(who,'r'+(now%1e8)),who,'Rig',o.color,o.price,now,null);else if(was.color!==o.color)paintRig.run(o.color,was.id)
    },
    list:who=>who?mine.all(who):[],
    // The car with this ride id, with its owner; null when nobody owns it.
    get:id=>typeof id==='string'?one.get(id)||null:null,
    // B2069: the helicopters and boats of this identity, and one by its id with its owner.
    crafts:who=>who?crafts.all(who):[],
    craft:id=>typeof id==='string'?craft.get(id)||null:null,
    // Where one of them was left (null: it is a wreck and stands nowhere until it is brought).
    place(id,at){placed.run(at?.x??null,at?.y??null,at?.z??null,at?.a??null,at?.on?JSON.stringify(at.on):null,id)},
    // Returns {error} or {car, money: the purse state}. B2069: seen: the price the player saw, refused when it is another; key: the
    // page's own name for this purchase, the same one again buys nothing.
    // B2343: tyre: the tyres it leaves the salon with, cost: what is paid then (salon-rules.js total). What it sells for stays by the car's own price.
    buy(who,type,color,now,card=false,{seen,key,tyre='',cost=goods(type)?.price}={}){
      if(!who)return {error:'Oota, ühendus alles käib'}
      const c=goods(type),other=kindOf(type)!=='car'
      if(!c)return {error:'Sellist asja ei müüda'}
      if(!validColor(color,type))return {error:'Vali värv'}
      if(seen!==undefined&&seen!==cost)return {error:'Hind on nüüd €'+cost+' · vaata üle ja osta uuesti'}
      const buy=typeof key==='string'&&/^[\w-]{6,40}$/.test(key)?key:null
      if(buy&&bought.some(q=>q.get(who,buy)))return {error:'See ost on juba tehtud'}
      if(other?crew.get(who).n>=mostCrafts:count.get(who).n>=most)return {error:other?'Sul on juba '+mostCrafts+' kopterit ja paati · müü mõni enne ära':'Sul on juba '+most+' autot · rohkem garaaži ei mahu'}
      const st=money.adjust(who,-cost,now,card?'bank':'cash','card','car-buy')
      if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+cost}
      let id
      for(let n=(other?crew:count).get(who).n+1;;n++){id=ownId(who,(other?'c':'')+n+'-'+(now%100000)+(seq++%10));if(!one.get(id)&&!craft.get(id))break}
      adds[+other].run(id,who,type,color,c.price,now,buy);if(tyre&&!other)firstTyre.run(tyre,tyre,id)
      return {car:{id,type,color,price:c.price,made:now},money:st}
    },
    // B2082: a car that was won (the casino's wheel): it costs nothing and is worth what the shop asks for it. The same key gives one car.
    // B2212: a ship its owner built (server/msg/business.mjs): paid for already, made once for a key. The shop's own keys cannot look like this one.
    build(who,type,color,price,now,key){
      const had=bought[1].get(who,key);if(had)return had
      if(!who||kindOf(type)!=='boat'||!/^yard:/.test(key))return null
      let id;for(let n=crew.get(who).n+1;;n++){id=ownId(who,'c'+n+'-'+(now%100000)+(seq++%10));if(!one.get(id)&&!craft.get(id))break}
      adds[1].run(id,who,type,color,price,now,key);return {id}
    },
    give(who,type,color,now,key){
      const c=byType[type],had=bought[0].get(who,key);if(had)return had
      if(!who||!c)return null
      let id;for(let n=count.get(who).n+1;;n++){id=ownId(who,n+'-'+(now%100000)+(seq++%10));if(!one.get(id)&&!craft.get(id))break}
      adds[0].run(id,who,type,color,c.price,now,key);return {id}
    },
    // B2069: sold back to the shop for a part of what was paid (autod-rules.js sellFor). wrecked: it lies as a wreck in the city.
    // Returns {error} or {got, money}.
    sell(who,id,now,wrecked=false){
      const c=one.get(id)||craft.get(id)
      if(!c||c.who!==who)return {error:'See pole sinu oma'}
      const got=sellFor(c,wrecked)
      // The money first and then the row: a sale said twice finds no row, and a full purse keeps the thing.
      const st=money.adjust(who,got,now,'cash','bourse','car-sell')
      if(!st)return {error:'Raha ei mahu enam taskusse'}
      drop.run(id);dropCraft.run(id)
      return {got,money:st}
    },
    // B2227: what the shop would give for all of them now. wrecked(id, type): does it lie as a wreck?
    worth:(who,wrecked=()=>false)=>[...mine.all(who),...crafts.all(who)].reduce((n,c)=>n+sellFor(c,wrecked(c.id,c.type)),0),
    // B2291: other tyres under it, from the pocket or, when that is too little, by card. The set stays the car's: the next time only
    // the work is paid. Returns {error} or {money}.
    fit(who,id,kind,now){
      const c=one.get(id);if(!c||c.who!==who)return {error:'See pole sinu auto'}
      const sets=setsOf(c.sets),price=cost(kind,sets)
      const st=money.adjust(who,-price,now,'cash','card','tyres')||money.adjust(who,-price,now,'bank','card','tyres')
      if(!st)return {error:'Raha ei jätku · vaja €'+price}
      if(kind&&!sets.includes(kind))sets.push(kind)
      setTyre.run(kind||null,sets.join(','),id)
      return {money:st}
    },
    tune:(id,on)=>setSong.run(on?1:0,id),
    // The fee to bring the car out: delivery, or recovery when the one left in the city is a wreck or sank. A car that is
    // simply not in the city (the city empties when its last player leaves) is brought for the delivery fee.
    fee:(car,left)=>left&&(left.wear>=3||left.sank)?recovery(car):delivery,
    sold:id=>drop.run(id), // tests and a future sale back
    // B2073: the garage: how many bays this identity has (0 for none).
    bays:who=>who?garage.get(who)?.bays||0:0,
    // Buys a garage, or a bigger one for the difference. Returns {error} or {bays, money}.
    buyGarage(who,bays,now,card=false){
      if(!who)return {error:'Oota, ühendus alles käib'}
      const have=garage.get(who)?.bays||0,cost=upgradeCost(have,bays)
      if(cost==null)return {error:have>=bays&&garageOf(bays)?'Sul on juba vähemalt '+bays+' kohaga garaaž':'Sellist garaaži ei müüda'}
      const st=money.adjust(who,-cost,now,card?'bank':'cash','card','garage')
      if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+cost}
      putGarage.run(who,bays,now)
      return {bays,money:st}
    },
    // Puts the owner's car into a free bay: returns the bay, or {error}.
    store(who,id){
      const c=one.get(id)
      if(!c||c.who!==who)return {error:'See pole sinu auto'}
      if(c.bay!=null)return {bay:c.bay}
      const b=freeBay(garage.get(who)?.bays||0,taken(who))
      if(b<0)return {error:(garage.get(who)?.bays?'Garaaž on täis':'Sul pole garaaži · osta see „Sõidukid“ äpist')}
      setBay.run(b,null,null,id)
      return {bay:b}
    },
    // B2074: into the garage of the owner's luxury home, which has that many bays; the caller has asked whose the home is.
    park(who,id,place,bays){
      const c=one.get(id)
      if(!c||c.who!==who)return {error:'See pole sinu auto'}
      if(c.bay==null&&c.place===place&&c.slot<bays)return {place,slot:c.slot}
      const s=freeBay(bays,mine.all(who).filter(q=>q.bay==null&&q.place===place&&q.id!==id).map(q=>q.slot))
      if(s<0)return {error:'Selle kodu garaaž on täis'}
      setBay.run(null,place,s,id)
      return {place,slot:s}
    },
    // The car leaves its bay (driven out, or brought somewhere): true when it was in one.
    unstore(who,id){const c=one.get(id);if(!c||c.who!==who||c.bay==null&&c.place==null)return false;setBay.run(null,null,null,id);return true},
    close:()=>db.close()
  }
}
