// B2066: cars of one's own (public/autod-rules.js), per player identity in the graffiti database file. A purchase is the
// server's own debit (money.adjust, from the pocket or by card from the account); refused, nothing is written. The cars
// stand in the city as ordinary rides with an 'own-' id: the message handler (server/msg/autod.mjs) brings one to the
// street and takes back the one standing there before, so a car is never in two places.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {byType,most,ownId,validColor,delivery,recovery} from '../public/autod-rules.js'

export function autodStore(path=':memory:',money){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'autod',[`
    CREATE TABLE IF NOT EXISTS autod(id TEXT PRIMARY KEY, who TEXT NOT NULL, type TEXT NOT NULL, color INTEGER NOT NULL, price INTEGER NOT NULL, made INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS autod_who ON autod(who)`])
  const mine=db.prepare('SELECT id,type,color,price,made FROM autod WHERE who=? ORDER BY made')
  const one=db.prepare('SELECT id,who,type,color,price FROM autod WHERE id=?')
  const count=db.prepare('SELECT COUNT(*) n FROM autod WHERE who=?')
  const add=db.prepare('INSERT INTO autod(id,who,type,color,price,made) VALUES (?,?,?,?,?,?)')
  const drop=db.prepare('DELETE FROM autod WHERE id=?')
  let seq=0
  return {
    list:who=>who?mine.all(who):[],
    // The car with this ride id, with its owner; null when nobody owns it.
    get:id=>typeof id==='string'?one.get(id)||null:null,
    // Returns {error} or {car, money: the purse state}.
    buy(who,type,color,now,card=false){
      if(!who)return {error:'Oota, ühendus alles käib'}
      const c=byType[type]
      if(!c)return {error:'Sellist autot ei müüda'}
      if(!validColor(color))return {error:'Vali värv'}
      if(count.get(who).n>=most)return {error:'Sul on juba '+most+' autot · rohkem garaaži ei mahu'}
      const st=money.adjust(who,-c.price,now,card?'bank':'cash','card')
      if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+c.price}
      let id
      for(let n=count.get(who).n+1;;n++){id=ownId(who,n+'-'+(now%100000)+(seq++%10));if(!one.get(id))break}
      add.run(id,who,type,color,c.price,now)
      return {car:{id,type,color,price:c.price,made:now},money:st}
    },
    // The fee to bring the car out: delivery, or recovery when the one left in the city is a wreck or sank. A car that is
    // simply not in the city (the city empties when its last player leaves) is brought for the delivery fee.
    fee:(car,left)=>left&&(left.wear>=3||left.sank)?recovery(car):delivery,
    sold:id=>drop.run(id), // tests and a future sale back
    close:()=>db.close()
  }
}
