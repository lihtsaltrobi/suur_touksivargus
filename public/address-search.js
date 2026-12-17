// B1460: the taxi's address search. Pure, so node tests and the server share it. The street index
// (server/street-index.json.gz, tools/pack-street-index.mjs) holds every named street of the bundled
// archives with a point on it, its town, and the house numbers OSM knows, each at the kerb before the house.

// Typed text and names compare without case, accents or the usual Estonian street words.
export function plain(s){
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/\bmaantee\b/g,'mnt').replace(/\bpuiestee\b/g,'pst').replace(/\b(tanav|tn)\b\.?/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim()
}
const houseNo=/^\d{1,4}[a-z]?(?:[/-]\d{1,4}[a-z]?)?$/
// "Rüütli 5, Pärnu" or "rüütli 5 pärnu": the street, the house number and a town, each optional.
export function parse(text,towns=[]){
  let [main,town='']=String(text).split(',',2).map(plain)
  let words=main.split(' ').filter(Boolean)
  // A last word naming a town filters by it, unless it is all there is.
  if(!town&&words.length>1){
    const last=words.at(-1)
    if(!houseNo.test(last)&&towns.some(t=>plain(t)===last)){town=last;words=words.slice(0,-1)}
  }
  let number=''
  const at=words.findLastIndex(w=>houseNo.test(w))
  if(at>0){number=words[at];words.splice(at,1)}
  return {street:words.join(' '),number,town}
}
// How well a name matches: 0 the same, 1 starts so, 2 a word starts so, 3 inside it, 9 not at all.
export function rank(name,q,n=plain(name)){
  return !q?9:n===q?0:n.startsWith(q)?1:n.includes(' '+q)||n.includes('-'+q)?2:n.includes(q)?3:9
}
// Which town a point belongs to: the one it is deepest inside by size, with the km outside it
// when it is in no town (0 inside). towns: [[name,x,z,people]].
export function townOf(towns,x,z){
  let best=0,score=Infinity
  towns.forEach(([,u,v,people],i)=>{const s=Math.hypot(x-u,z-v)/(1200*Math.sqrt(people/1e4));if(s<score){score=s;best=i}})
  const [,u,v]=towns[best]||[]
  return [best,score<2?0:Math.round(Math.hypot(x-u,z-v)/1000)]
}
// "12 km Tallinnast": the elative is the name plus -st, but for Tallinn's genitive.
export const from=(town,km)=>km?km+' km '+(town==='Tallinn'?'Tallinna':town)+'st':town

const plains=new WeakMap()
// index: {towns:[[name,x,z,people]],streets:[[name,town index,km out,x,z,houses "no x z|…"]],places:[[name,x,z]]}.
// at: the player, for nearer first. Returns up to limit {kind,name,town,x,z,note}.
export function search(index,text,at={x:0,z:0},limit=8){
  const {towns=[],streets=[],places=[]}=index
  const q=parse(text,towns.map(t=>t[0]))
  if(!q.street&&!q.town)return []
  const near=o=>Math.hypot(o.x-at.x,o.z-at.z),inTown=(name)=>!q.town||plain(name).startsWith(q.town)
  const out=[]
  // A town alone ("Tartu"), or a town named after the comma with no street.
  if(!q.number)for(const [name,x,z,people] of towns){
    const r=q.street?rank(name,q.street):rank(name,q.town)
    if(r<9&&(!q.street||inTown(name)))out.push({kind:'town',name,town:'',x,z,r,order:0,size:people})
  }
  // Each name made plain once per index: 25 000 streets take a few ms then.
  if(!plains.has(streets))plains.set(streets,streets.map(s=>plain(s[0])))
  const flat=plains.get(streets)
  if(q.street)for(const [k,s] of streets.entries()){
    const [name,t,km,x,z,houses]=s,r=rank(name,q.street,flat[k]),town=towns[t]?.[0]||''
    if(r===9||!inTown(town))continue
    const o={kind:'street',name,town:from(town,km),x,z,r,order:2}
    if(q.number){
      const h=house(houses,q.number)
      if(h)Object.assign(o,{kind:'house',name:name+' '+h.no,x:h.x,z:h.z,order:1})
      else o.note=houses?'Maja '+q.number+' pole kaardil · tänava keskele':'Majanumbreid pole · tänava keskele'
    }
    out.push(o)
  }
  if(q.street&&!q.number&&!q.town)for(const [name,x,z] of places){
    const r=rank(name,q.street)
    if(r<9)out.push({kind:'place',name,town:'',x,z,r,order:3})
  }
  // Better match first; at the same match a found house, a town, a street, a place; then nearer.
  for(const o of out)o.d=near(o)
  out.sort((a,b)=>a.r-b.r||a.order-b.order||a.d-b.d)
  // One street name and town once: two pieces of the same street give the nearer one.
  const seen=new Set(),list=[]
  for(const o of out){
    const key=o.kind+'|'+o.name+'|'+o.town
    if(seen.has(key))continue
    seen.add(key);list.push({kind:o.kind,name:o.name,town:o.town,x:o.x,z:o.z,...o.note&&{note:o.note}})
    if(list.length>=limit)break
  }
  return list
}
// A house number in "5 10 -3|5a 20 4|…", case and spaces aside.
export function house(houses,no){
  if(!houses)return null
  const want=plain(no).replace(/\s/g,'')
  for(const part of houses.split('|')){
    const [n,x,z]=part.split(' ')
    if(plain(n)===want)return {no:n,x:+x,z:+z}
  }
  return null
}
