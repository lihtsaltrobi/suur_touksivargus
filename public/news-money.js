// B2252: Majandusleht, the weekly page of Tõuksi Tõde about the city's money. The server writes it (server/economy-page.mjs) and
// says there how nobody can be read out of it; here it is only set in print. Its frame and tabs are in news.js.
import {el} from './phone-ui.js'

const euro=n=>n.toLocaleString('et-EE',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2}).replace(/\s/g,' ')+' €'
const month=['jaanuar','veebruar','märts','aprill','mai','juuni','juuli','august','september','oktoober','november','detsember']
const day=d=>{const [,m,n]=d.split('-').map(Number);return n+'. '+month[m-1]}
export const span=p=>day(p.week)+' – '+day(p.to)
const part=(name,...kids)=>el('section','',el('h5','',name),...kids)
const line=(name,value)=>el('li','',el('span','',name),el('b','',value))
const cap=s=>s[0].toUpperCase()+s.slice(1)
const prices=list=>el('ul','',...list.map(q=>line(cap(q.name),euro(q.was)+' → '+euro(q.now))))

export function moneyPage(p,turns=[]){
  const box=el('article','ledger')
  if(!p){box.append(el('p','sys','Esimene Majandusleht ilmub esmaspäeval. Toimetus teritab pliiatsit.'));return box}
  box.append(el('small','meta','Nädal '+span(p)),el('h4','',p.headline),el('p','',p.body))
  if(p.flow)box.append(part('Linna raha',el('ul','',line('Tuli juurde umbes',p.flow.came),line('Läks ära umbes',p.flow.went)),
    el('p','small','Arvestatud on kogu linn koos. Mängijalt mängijale läinud raha siin ei ole.')))
  if(p.prices){
    const {up,down}=p.prices
    if(up.length)box.append(part('Läks kallimaks',prices(up)))
    if(down.length)box.append(part('Läks odavamaks',prices(down)))
    if(!up.length&&!down.length)box.append(part('Hinnad',el('p','','Hinnad seisid paigal. Poepidajad kinnitavad, et see on ajutine.')))
  }
  if(p.much.length)box.append(part('Palju tehti',el('p','',cap(p.much.join(', '))+'.')))
  if(p.little.length)box.append(part('Tegijaid napib',el('p','',cap(p.little.join(', '))+'. Tule appi!')))
  box.append(el('p','small','Tööd on tähestiku järjekorras. Summa trükime ainult siis, kui kellegi rahakotti sellest välja ei loe.'))
  const go=turns.filter(Boolean);if(go.length)box.append(el('div','ph-actions',...go))
  return box
}
