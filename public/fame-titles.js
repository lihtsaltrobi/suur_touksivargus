// B2120: the titles one earns with the five directions of the reputation (fame-rules.js): what a mix of high and low makes of one. A title
// is earned while its conditions hold; the one that asks the most is worn by itself, another earned one by choice. Pure rules. The place in
// the list travels under the name (OFFSET + place in the snapshot's `rep`), so a new title goes to the end.
export const OFFSET=1000
const t=(name,need,tone=0)=>({name,need,tone}) // need: at least so much, or at most when below nought; tone 1 good, -1 feared, 0 neither
export const titles=[
  t('Kodanik',{}),
  t('Korralik inimene',{law:25},1),t('Huligaan',{law:-25},-1),t('Hea naaber',{folk:25},1),t('Kardetud naaber',{folk:-25},-1),
  t('Nurgatagune',{under:22}),t('Nuhk',{under:-18}),t('Kontorirott',{trade:25},1),t('Igavene võlgnik',{trade:-20},-1),t('Tuttav nägu',{fame:25}),
  t('Linna südametunnistus',{law:55},1),t('Kõigi sõber',{folk:58},1),t('Allilma vanem',{under:58},-1),t('Suurettevõtja',{trade:60},1),t('Superstaar',{fame:60}),
  t('Linna hirm',{law:-50,folk:-45},-1),t('Rahva Robin Hood',{folk:28,under:25}),t('Kohalik kangelane',{law:28,folk:32},1),t('Jõukude nuhtlus',{law:28,under:-18},1),
  t('Aus äriinimene',{trade:32,folk:28},1),t('Kaksikelu elaja',{trade:32,under:26}),t('Skeemitaja',{trade:30,law:-24},-1),t('Südametu boss',{trade:30,folk:-24},-1),
  t('Esikaane ettevõtja',{trade:32,fame:32},1),t('Kurikuulus',{fame:32,law:-26},-1),t('Rahva staar',{fame:32,folk:30},1),t('Vihatud kuulsus',{fame:30,folk:-26},-1),
  t('Allilma legend',{fame:32,under:30},-1),t('Öine kunde',{law:-26,under:26},-1),t('Topeltagent',{law:26,under:26}),t('Aus pätt',{folk:26,law:-24}),
  t('Musta turu kuller',{under:26,trade:-16},-1),t('Linna uhkus',{law:38,folk:42,trade:38,fame:38},1),t('Kõigi jutuaine',{fame:42,under:34,trade:34})
]
const fits=(q,s)=>Object.entries(q.need).every(([k,v])=>v>0?(s[k]||0)>=v:(s[k]||0)<=v)
const weight=q=>Object.values(q.need).reduce((n,v)=>n+Math.abs(v),0)
export const earned=s=>titles.map((q,i)=>[i,weight(q)]).filter(([i])=>fits(titles[i],s||{})).sort((a,b)=>b[1]-a[1]).map(([i])=>i)
// The one worn: the chosen one while it is earned, else the one that asks the most.
export const worn=(s,chosen=-1)=>{const l=earned(s);return l.includes(chosen)?chosen:l[0]}
const tones={1:'#72f6ad',0:'#ffffff','-1':'#ffca28'}
// Under a name tag: [least, name, colour] as stats-rules.js rank gives it, for a number of the snapshot; null when it is no title.
export const tagOf=rep=>{const q=Number.isInteger(rep)?titles[rep-OFFSET]:null;return !q?null:[0,q.name,tones[q.tone]]}
// How far it is to a title one does not have: what is still missing in all directions together.
export const short=(s,i)=>Object.entries(titles[i].need).reduce((n,[k,v])=>n+Math.max(0,v>0?v-(s[k]||0):(s[k]||0)-v),0)
export const nearest=(s,n=3)=>titles.map((q,i)=>[i,short(s,i)]).filter(([,d])=>d>0).sort((a,b)=>a[1]-b[1]).slice(0,n).map(([i])=>i)
// What the next step of a direction opens.
export const steps={
  law:[[35,'politsei hoiatab, enne kui trahvib'],[60,'kautsjon on viiendiku väiksem']],
  folk:[[25,'möödujad tervitavad sind'],[60,'söök on poes 15 % odavam']],
  under:[[35,'röövlid jätavad su rahule'],[60,'salakauba eest saad 6 % rohkem']],
  trade:[[25,'inimesed küsivad sinult tööd'],[60,'pank laenab 40 % rohkem']],
  fame:[[35,'sind tuntakse tänaval ära'],[60,'uudised sinust levivad kaks korda kiiremini']]
}
export const nextStep=(s,k)=>steps[k].find(([n])=>(s[k]||0)<n)||null
