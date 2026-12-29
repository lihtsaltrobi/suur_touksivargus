// B2225: the drawn sign of a town or a part of one, shown instead of its name in letters when one comes into it (areas.js, hud.js announce).
// A picture is fetched when a tile with its place comes near, so it is there at the border; one that is not there yet, or that a place does
// not have, leaves the letters as they were. Pure but for the pictures. The small places share the plates without a name (dev/area-signs.py):
// the name is written on the plate by the page (hud.js, style.css #area .plate).
import {table,plates,coast,widths} from './area-signs-table.js'

// What names a place: the title of the banner and the town it is in. A part that is called as its district is (Pirita) has the district's.
export function signOf(title,city=''){
  if(title===city||!city)return table['']?.[title]??null
  const own=table[city];if(!own)return null
  return own[title]??own[title.replace(/ asum$/,' linnaosa')]??own[title.replace(/ linnaosa$/,' asum')]??null
}
// The plates of the parts of towns, by their names on the map. A part that is not here keeps its letters.
const parts={}
for(const [plate,town,names] of [
  ['paneelmajad','Tallinn','Seli,Priisle,Mustakivi,Katleri,Kuristiku,Pae,Loopealse,Paevälja,Sääse,Siili'],['paneelmajad','Tartu','Jaamamõisa'],['paneelmajad','Võru','Võrusoo'],
  ['puumajad','Tallinn','Kitseküla,Veerenni,Sibulaküla,Luite'],['puumajad','Tartu','Ülejõe,Riiamäe'],['puumajad','Pärnu','Ülejõe'],['puumajad','Võru','Kesklinna'],
  ['aedlinn','Tallinn','Kivimäe,Männiku,Liiva,Laagri,Raudalu,Kose,Merimetsa,Mähe,Lepiku,Laiaküla,Tiskre,Vismeistri,Pikaliiva,Mustjõe'],
  ['aedlinn','Tartu','Vana-Tammelinna,Uus-Tammelinna,Tammelinna,Variku,Veeriku,Vana-Ihaste,Uus-Ihaste,Ihaste'],
  ['aedlinn','Elva','Üle-Raudtee,Verevi,Mahlamäe,Kulbilohu,Kesklinna,Peedu,Arbimäe,Kruusa,Kadaka'],
  ['toostus','Tallinn','Sõjamäe,Väo,Kadaka,Järve'],['toostus','Tartu','Ropka tööstuse,Veeriku tööstuse'],
  ['moodne-linn','Tallinn','Südalinna,Sikupilli,Uuslinna'],['moodne-linn','Tartu','Uueturu,Südalinna'],['moodne-linn','Pärnu','Kesklinna'],
])for(const name of names.split(','))(parts[town]??={})[name]=plate
// The small islands off the counties of the mainland, Vormsi, Kihnu and Piirissaar among them.
const islands={'Harju maakond':'Koipsi,Rammu,Äksi,Idaotsa,Lääneotsa,Kelnase','Pärnu maakond':'Lemsi,Linaküla,Rootsiküla,Sääre,Manija','Tartu maakond':'Piiri,Saare,Tooni',
  'Lääne maakond':'Hullo,Kersleti,Borrby,Rumpo,Diby,Fällarna,Förby,Hosby,Norrby,Rälby,Saxby,Sviby,Söderby,Suuremõisa,Hobulaiu'}
const listed=lists=>Object.fromEntries(Object.entries(lists).map(([county,l])=>[county,new Set(l.split(','))])),onIsland=listed(islands),onCoast=listed(coast)
// Which plate a place has: the title of the banner, its town ('' or the title itself: a settlement) and its county.
export function plateOf(title,city='',county=''){
  if(city&&title!==city)return parts[city]?.[title.replace(/ (asum|linnaosa)$/,'')]??null
  if(!title||/ (asum|linnaosa|maakond)$/.test(title))return null
  const [name,swedish]=title.split(' / '),plain=name.replace(/ küla$/,'')
  if(/ alevik$/.test(name))return 'alevik'
  if(/ alev$/.test(name)||!/kül[aä]$/.test(name)||name==='Mõisaküla'&&county==='Viljandi maakond')return 'vaikelinn'
  if(county==='Võru maakond')return 'voru-ja-setomaa-kula' // (Setomaa is in it)
  if(swedish)return 'rannarootsi-kula'
  if(county==='Saare maakond'||county==='Hiiu maakond'||onIsland[county]?.has(plain))return 'saarekula'
  return onCoast[county]?.has(plain)?'rannakula':'kula'
}
// A name as people say it: without what kind of place it is, and a part of a town in the nominative.
export function spoken(title){
  const kind=/ (asum|linnaosa)$/
  if(kind.test(title))return title.replace(kind,'').replace(/linna$/,'linn').replace(/tööstuse$/,'tööstus')
  return title.split(' / ').map(n=>n.replace(/ (küla|alevik|alev)$/,'')).join(' / ')
}
// How high the letters of these lines may be on a plate, as a share of its width: the longest line fits the field, and all of them its height.
const EDGE=.16,LINE=1.02 // the dark edge of the letters on both sides; the height of a line, both in letters' heights
export function letters(lines,[,w,h,[l,t,r,b]]){
  const wide=Math.max(...lines.map(s=>[...s].reduce((n,c)=>n+(widths[c]??70),0)/100))+EDGE
  return Math.min((r-l)/wide,(b-t)*h/w/(lines.length*LINE),.14)
}
// The sign of a place, its own or the plate it shares: [picture, what it says, width, height], and of a plate also {field, lines, type}.
export function signFor(title,city='',county=''){
  const own=signOf(title,city);if(own)return own
  const plate=plates[plateOf(title,city,county)];if(!plate)return null
  const says=spoken(title),lines=plate[0]==='pohi-rannarootsi-kula'?says.split(' / '):[says]
  return [plate[0],says,plate[1],plate[2],{field:plate[3],lines,type:letters(lines,plate)}]
}
export const path=sign=>'/area-signs/'+sign[0]+'.webp'
const got=new Map()
function fetched(sign,make=()=>new Image()){
  let q=got.get(sign[0])
  if(!q){
    const img=make();got.set(sign[0],q={img,ready:false})
    img.onload=()=>{q.ready=true};img.onerror=()=>{got.delete(sign[0])} // (asked for again the next time)
    img.decoding='async';img.src=path(sign)
  }
  return q
}
// The picture of a sign that has come, else null (and it is on its way).
export const picture=(sign,make)=>{const q=sign&&fetched(sign,make);return q?.ready?q.img:null}
// A tile that has come: the signs of its places. tile.areas: [names, edges]; a place's town is another area of the same tile.
const seen=new WeakSet()
// (The letters of the plates are the phone's, public/phone.css: asked for with the first plate, so that they are there with it.)
let type=false
const near=(sign,make)=>{if(sign[4]&&!type){type=true;globalThis.document?.fonts?.load?.("1000 20px 'DM Phone'")?.catch?.(()=>{})}fetched(sign,make)}
export function ahead(tile,make){
  if(!tile?.areas||seen.has(tile))return
  seen.add(tile)
  const towns=new Map(tile.areas.filter(([n])=>n[1]).map(([n])=>[n[1],n[0]]))
  for(const [t,county] of towns){
    const town=signFor(t,t,county);if(town)near(town,make)
    for(const [n] of tile.areas){const last=n.filter(Boolean).at(-1);const s=last&&!towns.has(last)&&signFor(last,t,county);if(s)near(s,make)}
  }
}
