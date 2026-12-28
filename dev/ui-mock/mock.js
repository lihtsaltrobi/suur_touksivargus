// B2050: what both mockups (a.html, b.html) share: the words, the settings, the places, the real streets of Tallinn and the keys.
// ?view=menu|seaded|kaart|telefon &tab=heli &row=2 &entry=1 &login (settings from the welcome screen).
export const q=new URLSearchParams(location.search)
export const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(k=>k!=null&&k!==false));return e}
export const tabs=[['graafika','Graafika'],['heli','Heli'],['kaamera','Kaamera'],['juhtimine','Juhtimine'],['pult','Pult ja puude'],['klahvid','Klahvid']]
const off=['Väljas','Sees'],three=['Väljas','Mõõdukas','Tugev']
// [name, choices or [least, most, step, unit], what is chosen, what it does]
export const settings={
  graafika:[
    ['Pildi kvaliteet',['Automaatne','Madal','Keskmine','Kõrge'],0,'Automaatne valib ise, millega sinu seade hakkama saab.'],
    ['Joonistaja',['WebGPU','WebGL'],0,'Kui pilt on vigane või mäng hakib, proovi teist. Valik laeb mängu uuesti.'],
    ['Silumine',['MSAA','TAA','Mõlemad'],1,'Teeb servad siledaks. TAA on kõige rahulikum liikumises.'],
    ['Toonivastendus',['Tavaline','Filmic','ACES','Väljas'],0,'Kui eredad on valged seinad ja kui tume on vari.'],
    ['Varjud nurkades',three,1,'Tumendab nurki ja autode aluseid, et asjad seisaksid maas.'],
    ['Valguse kuma',three,1,'Laternad ja päike kiirgavad ümber oma serva.'],
    ['Teravussügavus',off,1,'Kaugus läheb häguseks, kui kellegagi räägid.'],
    ['Liikumisudusus',off,0,'Kiirel sõidul venib pilt servades.']],
  heli:[
    ['Kõik helid',off,1,'Vaigistab kogu mängu. Sama teeb klahv V.'],
    ['Muusika helitugevus',[0,100,5,' %'],70,'Autoraadio, klubid ja tänavamuusikud.'],
    ['Muusika',off,1,'Mängib taustaks lugusid. Sama teeb klahv N.'],
    ['Lugu vanalinna katustel',['Smilers','Oma fail'],0,'Oma fail jääb ainult sinu brauserisse.']],
  kaamera:[
    ['Vaate tundlikkus',[20,300,10,' %'],100,'Kui kiiresti vaade hiire, pulga või näpuga pöörab.'],
    ['Üles-alla vastupidi',off,0,'Hiir üles vaatab alla, nagu lennukis.'],
    ['Kaamera raputus',[0,100,10,' %'],100,'Null jätab pildi löögi ja avarii ajal paigale.'],
    ['Horisont alati otse',off,0,'Kaamera ei kaldu kurvis. Aitab, kui pea käib ringi.']],
  juhtimine:[
    ['Sõiduabi',['Väljas','Tavaline','Tugev'],1,'Piduri-, veojõu- ja stabiilsuskontroll.'],
    ['Tabamusefektid',['Väljas','Tagasihoidlik','Tugev'],1,'Välgatus ja hetkeline seisak löögi ajal.'],
    ['Sihtmärgile lukustumine',['Väljas','Pehme','Kõva'],1,'Vaade jälgib vastast. Klahv Ö, puldil R3.']],
  pult:[
    ['Puldi surnud tsoon',[0,40,5,' %'],15,'Suurenda, kui tegelane kõnnib ise, ilma et pulka puudutad.'],
    ['Sihtimisabi',['Väljas','Nõrk','Tugev'],1,'Aeglustab ristikut vastase kohal, puldil ja puuteekraanil.']],
  klahvid:[
    ['Liikumine',['WASD','Nooled'],0,'Kumma käega sõidad ja kõnnid.'],
    ['Kasuta',['E'],0,'Autosse, uksest sisse, jutule. Vajuta Enter ja siis uut klahvi.'],
    ['Jookse',['Shift'],0,'Vajuta Enter ja siis uut klahvi.'],
    ['Hüppa, autoga käsipidur',['Space'],0,'Vajuta Enter ja siis uut klahvi.'],
    ['Telefon',['O'],0,'Vajuta Enter ja siis uut klahvi.'],
    ['Kaart',['M'],0,'Vajuta Enter ja siis uut klahvi.']]}
export const entries=[['jatka','Jätka','Soo tänav, kell 20:42'],['kaart','Kaart','Kalamaja on 740 m kaugusel'],['telefon','Telefon','2 uut teadet'],['tood','Tööd','Vii pakk Kalamajja, €35'],['riietus','Riietus','Vahetada saab kodus ja riidepoes'],['seaded','Seaded','Pilt, heli, kaamera, klahvid'],['lahku','Lahku','Raha ja varustus jäävad alles']]
export const places=[['Balti jaam',198,-106,'R'],['Vanalinn',638,118,'★'],['Toompea',100,252,'★'],['Telliskivi',-267,-145,'€'],['Kadriorg',3157,39,'★'],['Lennusadam',246,-1399,'★'],['Kontor',11,6,'⌂']]
export const kinds=[['Lugu','?'],['Tööd','!'],['Mängud','◆'],['Poed','€'],['Kodud','⌂'],['Jaamad','R'],['Vaated','★']]
export const goal={name:'Kalamaja',x:289,z:-618,line:'740 m · tõuksiga 2 min'},me={x:20,z:20,a:.6}
export const apps=[['messages','Sõnumid',2],['taxi','Takso'],['bankapp','Pank'],['work','Tööd',1],['camera','Kaamera'],['friends','Sõbrad'],['news','Uudised'],['scores','Edetabelid'],['bourse','Börs'],['events','Sündmused'],['story','Lugu'],['math','Arvuta']]

export const state={view:q.get('view')||'menu',tab:q.get('tab')||'graafika',row:+(q.get('row')||0),entry:+(q.get('entry')||0),login:q.has('login'),kind:1}
export const isRange=v=>typeof v[0]==='number'
export const text=([,v,at])=>isRange(v)?at+v[3]:v[at]
export function change(row,way,wrap=true){
  const [,v]=row
  if(isRange(v))row[2]=Math.max(v[0],Math.min(v[1],row[2]+way*v[2]))
  else row[2]=wrap?(row[2]+way+v.length)%v.length:Math.max(0,Math.min(v.length-1,row[2]+way))
}
// Up and down between the lines, left and right change the choice, Q and E (L1, R1) the tab, Esc back.
export function keys(draw){
  addEventListener('keydown',e=>{
    const s=state,list=s.view==='menu'?entries:settings[s.tab],d={ArrowDown:1,ArrowUp:-1}[e.code],h={ArrowRight:1,ArrowLeft:-1}[e.code]
    if(s.view==='menu'){
      if(d||h)s.entry=(s.entry+(d||h)+list.length)%list.length
      else if(e.code==='Enter')go(entries[s.entry][0]);else return
    }else if(s.view==='seaded'){
      if(d)s.row=(s.row+d+list.length)%list.length
      else if(h)change(list[s.row],h)
      else if(e.code==='KeyQ'||e.code==='KeyE'){const i=tabs.findIndex(t=>t[0]===s.tab)+(e.code==='KeyE'?1:-1);s.tab=tabs[(i+6)%6][0];s.row=0}
      else if(e.code==='Escape')s.view='menu';else return
    }else if(e.code==='Escape')s.view='menu';else return
    e.preventDefault();draw()
  })
  const go=name=>{if(['kaart','telefon','seaded'].includes(name)){state.view=name;draw()}}
  return go
}
// The streets of the game's own server (/roads, /country), drawn in the look of each mockup.
let map
export async function drawMap(canvas,look,{x,z,scale}){
  map??=await (await fetch('map.json')).json()
  const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(2,devicePixelRatio||1),c=canvas.getContext('2d');canvas.width=w*k;canvas.height=h*k
  const base=()=>{c.setTransform(k*scale,0,0,k*scale,k*(w/2-x*scale),k*(h/2-z*scale))}
  c.fillStyle=look.land;c.fillRect(0,0,canvas.width,canvas.height);base();c.lineJoin=c.lineCap='round'
  const patch=(list,from=0)=>{const t=new Path2D();for(const r of list){for(let i=from;i<r.length;i+=2)i>from?t.lineTo(r[i],r[i+1]):t.moveTo(r[i],r[i+1]);t.closePath()}return t}
  if(look.green){c.fillStyle=look.green;c.fill(patch(map.green),'evenodd')}
  const water=patch(map.sea);if(look.shore){c.lineWidth=look.shore[1]/scale;c.strokeStyle=look.shore[0];c.stroke(water)}c.fillStyle=look.sea;c.fill(water,'evenodd')
  const paths=[0,1,2].map(()=>new Path2D());for(const [n,...p] of map.roads){const t=paths[n];t.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)t.lineTo(p[i],p[i+1])}
  for(const pass of ['edge','fill'])paths.forEach((t,i)=>{const s=look[pass]?.[i];if(!s)return;c.lineWidth=s[1]/scale;c.strokeStyle=s[0];c.stroke(t)})
  // Houses stand up from the map: the wall's side is their height, the roof lies on it.
  if(look.house){const [wall,roof,line]=look.house,t=patch(map.houses,1);c.fillStyle=wall;c.fill(t)
    for(const [h,...p] of map.houses){const up=Math.min(26,h*.55);c.fillStyle=wall;c.beginPath();for(let i=0;i<p.length;i+=2){const n=(i+2)%p.length;c.moveTo(p[i],p[i+1]);c.lineTo(p[n],p[n+1]);c.lineTo(p[n],p[n+1]-up);c.lineTo(p[i],p[i+1]-up);c.closePath()}c.fill()
      c.beginPath();for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]-up):c.moveTo(p[i],p[i+1]-up);c.closePath();c.fillStyle=roof;c.fill();if(line){c.strokeStyle=line;c.lineWidth=1.1/scale;c.stroke()}}}
  const way=route(map.roads,me,goal)
  for(const [col,width] of look.way){c.beginPath();way.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.lineWidth=width/scale;c.strokeStyle=col;c.stroke()}
  return (a,b)=>[w/2+(a-x)*scale,h/2+(b-z)*scale]
}
// The shortest way along the streets (Dijkstra over their corners).
function route(roads,from,to){
  const near=new Map(),key=(x,z)=>Math.round(x/6)+','+Math.round(z/6),node=(x,z)=>{const k=key(x,z);if(!near.has(k))near.set(k,{x,z,on:[]});return near.get(k)}
  for(const [,...p] of roads)for(let i=2;i<p.length;i+=2){const n=Math.max(1,Math.ceil(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/12));let a=node(p[i-2],p[i-1]);for(let k=1;k<=n;k++){const b=node(p[i-2]+(p[i]-p[i-2])*k/n,p[i-1]+(p[i+1]-p[i-1])*k/n),d=Math.hypot(a.x-b.x,a.z-b.z);a.on.push([b,d]);b.on.push([a,d]);a=b}}
  const best=q=>[...near.values()].filter(n=>n.on.length).reduce((m,n)=>{const d=Math.hypot(n.x-q.x,n.z-q.z);return d<m[1]?[n,d]:m},[null,1e9])[0]
  const a=best(from),b=best(to),cost=new Map([[a,0]]),back=new Map(),open=new Set([a])
  while(open.size){let n=null;for(const o of open)if(!n||cost.get(o)<cost.get(n))n=o;open.delete(n);if(n===b)break;for(const [o,d] of n.on){const c=cost.get(n)+d;if(c<(cost.get(o)??1e9)){cost.set(o,c);back.set(o,n);open.add(o)}}}
  const out=[[to.x,to.z]];for(let n=b;n;n=back.get(n))out.push([n.x,n.z]);out.push([from.x,from.z]);return out
}
