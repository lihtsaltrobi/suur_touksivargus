// B1578: the performance check's numbers (andres #21133, #21165), before any optimising: a fixed route in a headless
// browser (tools/perf.mjs) and the server's own numbers (server/perf.mjs), kept per commit in perf/history.jsonl and
// drawn in perf/report.html, with a warning when a run goes over the budget or is clearly slower than the runs before.
// Pure, for the command and the tests.

// The route: four stops and a drive at 60 km/h along Tartu maantee towards Ülemiste. kind 'stand' waits for the tiles
// and then samples; 'drive' moves the player along the line at speed while sampling, so new tiles stream in.
export const route=[
  {id:'kesklinn',name:'Kesklinn · Estonia pst',kind:'stand',x:1150,z:250,a:0},
  {id:'rahvas',name:'Vanalinn · Raekoja plats (rahvarohke)',kind:'stand',x:637.7,z:117.8,a:3.14},
  {id:'ylemiste',name:'Ülemiste',kind:'stand',x:3667.1,z:1763.6,a:.82},
  {id:'tartu',name:'Tartu · Raekoja plats',kind:'stand',x:117590,z:114855,a:2.73},
  {id:'soit',name:'Sõit 60 km/h · Tartu mnt',kind:'drive',speed:60/3.6,line:[[1630,622],[1864,723],[2109,877],[2308,1033],[2680,1378],[2931,1549],[3080,1779]]}
]
// Limits a run should stay under (ms, counts, MB). Headless numbers depend on the machine: compare runs of one
// machine (label) with each other, the budget is a coarse floor.
export const budget={p95:33,p99:50,calls:2500,triangles:4e6,heap:1200,tiles:15000,lag95:50}
// A run is clearly slower than before when a number is this much over the median of the last runs of its label.
export const worse=1.2,last=5

export function percentile(list,q){
  if(!list.length)return 0
  const s=[...list].sort((a,b)=>a-b),i=Math.min(s.length-1,Math.max(0,Math.ceil(q/100*s.length)-1))
  return s[i]
}
const r1=n=>Math.round(n*10)/10
// Frame times (ms between frames) to the numbers we keep; long: frames over 50 ms.
export function frames(deltas){
  const d=deltas.filter(n=>n>0&&n<5000)
  const mean=d.length?d.reduce((a,b)=>a+b,0)/d.length:0
  return {n:d.length,p50:r1(percentile(d,50)),p95:r1(percentile(d,95)),p99:r1(percentile(d,99)),fps:mean?r1(1000/mean):0,long:d.filter(n=>n>50).length}
}
// Where a point is after s metres along a line, and the heading that faces along it (a figure faces -z).
export function along(line,s){
  let left=s
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],L=Math.hypot(bx-ax,bz-az)
    if(left<=L||i===line.length-1){const f=Math.min(1,left/L);return {x:ax+(bx-ax)*f,z:az+(bz-az)*f,a:Math.atan2(-(bx-ax),-(bz-az)),end:left>L}}
    left-=L
  }
  return {x:line[0][0],z:line[0][1],a:0,end:true}
}
// The numbers of one stop compared with the budget: a list of warnings in plain words.
const over=(name,what,v,lim,unit)=>v>lim?[name+': '+what+' '+v+unit+' > '+lim+unit]:[]
export function overBudget(run){
  const out=[]
  for(const [id,s] of Object.entries(run.stops||{})){
    out.push(...over(id,'kaader p95',s.p95,budget.p95,' ms'),...over(id,'kaader p99',s.p99,budget.p99,' ms'),...over(id,"draw call'e",s.calls,budget.calls,''),
      ...over(id,'kolmnurki',s.triangles,budget.triangles,''),...over(id,'JS mälu',s.heap,budget.heap,' MB'),...over(id,'ruutude laadimine',s.tiles,budget.tiles,' ms'))
  }
  if(run.server)out.push(...over('server','sündmuste tsükli viivitus p95',run.server.lag?.p95,budget.lag95,' ms'))
  return out
}
const median=l=>{const s=[...l].sort((a,b)=>a-b);return s.length?s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2:0}
// Numbers that grew by more than `worse` times the median of the last runs of the same label.
export const watched=['p95','p99','calls','triangles','heap','tiles']
export function slower(run,history){
  const before=history.filter(h=>h.label===run.label&&h!==run).slice(-last),out=[]
  if(!before.length)return out
  for(const [id,s] of Object.entries(run.stops||{}))for(const k of watched){
    const m=median(before.map(h=>h.stops?.[id]?.[k]).filter(Number.isFinite))
    if(m>0&&s[k]>m*worse)out.push(id+': '+k+' '+s[k]+' (varem keskmiselt '+r1(m)+')')
  }
  return out
}
// The server grows this many MB an hour from its memory samples [{t ms, rss MB}], measured from the first sample
// after the start's own settling; null under half an hour, too short to tell a leak from the start-up.
export const settle=600000,span=1800000
export function growth(samples){
  const from=samples.find(s=>s.t>=samples[0]?.t+settle)||samples[0],to=samples.at(-1)
  if(!from||!to||to.t-from.t<span)return null
  return r1((to.rss-from.rss)/((to.t-from.t)/3600000))
}
// One small SVG line chart of a number per run (oldest left), with the budget as a dashed line.
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
export function chart(title,points,limit){
  const W=420,H=150,pad=30,vals=points.map(p=>p.v),top=Math.max(limit||0,...vals,1)*1.1
  const x=i=>pad+(points.length<2?0:(W-2*pad)*i/(points.length-1)),y=v=>H-pad-(H-2*pad)*v/top
  const line=points.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.v).toFixed(1)).join(' ')
  const dots=points.map((p,i)=>'<circle cx="'+x(i).toFixed(1)+'" cy="'+y(p.v).toFixed(1)+'" r="3"><title>'+esc(p.commit+' · '+p.v)+'</title></circle>').join('')
  const lim=limit?'<line x1="'+pad+'" x2="'+(W-pad)+'" y1="'+y(limit).toFixed(1)+'" y2="'+y(limit).toFixed(1)+'" stroke="#c33" stroke-dasharray="4 3"/>':''
  return '<figure><figcaption>'+esc(title)+'</figcaption><svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="img" aria-label="'+esc(title)+'">'+
    '<line x1="'+pad+'" x2="'+pad+'" y1="'+(pad/2)+'" y2="'+(H-pad)+'" stroke="#999"/><line x1="'+pad+'" x2="'+(W-pad)+'" y1="'+(H-pad)+'" y2="'+(H-pad)+'" stroke="#999"/>'+
    '<text x="4" y="'+(pad/2+4)+'" font-size="10">'+esc(Math.round(top))+'</text>'+lim+'<path d="'+line+'" fill="none" stroke="#2563eb" stroke-width="2"/>'+dots+'</svg></figure>'
}
// The report page: for each label, each stop and number a chart over the runs, newest warnings on top.
export function report(history){
  const labels=[...new Set(history.map(h=>h.label))],parts=[]
  for(const label of labels){
    const runs=history.filter(h=>h.label===label),lastRun=runs.at(-1),warn=[...overBudget(lastRun),...slower(lastRun,runs)]
    parts.push('<h2>'+esc(label)+' · '+runs.length+' mõõtmist · viimane '+esc(lastRun.commit)+' ('+esc(lastRun.date)+')</h2>')
    parts.push(warn.length?'<ul class="warn">'+warn.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>':'<p>Eelarve piires.</p>')
    for(const stop of route){
      const pts=k=>runs.filter(h=>h.stops?.[stop.id]).map(h=>({v:h.stops[stop.id][k],commit:h.commit}))
      parts.push('<h3>'+esc(stop.name)+'</h3><div class="row">'+chart('kaader p95 (ms)',pts('p95'),budget.p95)+chart("draw call'id",pts('calls'),budget.calls)+chart('kolmnurgad',pts('triangles'),budget.triangles)+chart('JS mälu (MB)',pts('heap'),budget.heap)+chart('ruutude laadimine (ms)',pts('tiles'),budget.tiles)+'</div>')
    }
    const srv=k=>runs.filter(h=>h.server).map(h=>({v:k(h.server),commit:h.commit}))
    parts.push('<h3>Server</h3><div class="row">'+chart('sündmuste tsükli viivitus p95 (ms)',srv(s=>s.lag?.p95??0),budget.lag95)+chart('RSS mälu (MB)',srv(s=>s.rss),0)+chart('mälu kasv (MB tunnis)',srv(s=>s.growth??0),0)+'</div>')
  }
  return '<!DOCTYPE html><html lang="et"><head><meta charset="utf-8"><title>Suur Tõuksivargus · jõudlus</title><style>body{font:14px system-ui;margin:24px;color:#1d2433}'+
    '.row{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0}figcaption{font-weight:600}.warn{color:#b42318}</style></head><body><h1>Jõudlus</h1>'+
    '<p>Kaadri aeg on aeg kahe kaadri vahel (p95: 95% kaadritest on sellest kiiremad). Draw call on üks joonistuskäsk GPU-le. Ruutude laadimine on aeg kohale hüppamisest seni, kuni kõik üheksa mängijat ümbritsevat kaardiruutu (300 × 300 m) on ehitatud. Numbrid sõltuvad masinast: võrrelda tasub sama sildiga mõõtmisi. Punane katkendjoon on eelarve.</p>'+
    parts.join('')+'</body></html>'
}
