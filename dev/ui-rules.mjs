// B2050: what dev/ui-shots.mjs makes of its measurements: contrast, the count of faults and the order from worst to best. Pure.
export const LIMIT={text:12,tap:44,contrast:4.5,large:3}
const lin=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4
export const luminance=([r,g,b])=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b)
export function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
// Text over a background of its own: the see-through part of the text takes the ground's colour.
export const over=([r,g,b,a=1],ground)=>[r,g,b].map((c,i)=>c*a+ground[i]*(1-a))
// WCAG: large is 24 px, or 18.66 px when bold.
export const need=(size,weight)=>size>=24||size>=18.66&&weight>=700?LIMIT.large:LIMIT.contrast
// m: {texts:[{size,weight,color,ground,cut}],taps:[{w,h}],radii,colors,out,area}; area: share of the screen the window covers.
export function judge(m,phone){
  const small=m.texts.filter(t=>t.size<LIMIT.text-.05),dim=m.texts.filter(t=>t.ground&&contrast(over(t.color,t.ground),t.ground)<need(t.size,t.weight)-.05)
  const taps=m.taps.filter(t=>Math.min(t.w,t.h)<LIMIT.tap-.5)
  return {texts:m.texts.length,small:small.length,smallest:m.texts.length?Math.round(Math.min(...m.texts.map(t=>t.size))*10)/10:0,taps:m.taps.length,tight:taps.length,dim:dim.length,
    cut:m.texts.filter(t=>t.cut).length,out:m.out,sizes:new Set(m.texts.map(t=>Math.round(t.size*2)/2)).size,radii:m.radii,colors:m.colors,area:m.area,phone:!!phone}
}
// Faults as a share of what the window has, so a long list is not worse only for being long; 0 is clean, about 100 is bad throughout.
export function badness(j){
  const share=(n,of)=>of?n/of:0
  return Math.round(35*share(j.small,j.texts)+(j.phone?25:8)*share(j.tight,j.taps)+30*share(j.dim,j.texts)+20*Math.min(1,(j.cut+2*j.out)/6)+2*Math.max(0,j.sizes-5)+2*Math.max(0,j.radii-3))
}
export function rank(rows){ // rows: [{id,desk,phone,pad}] of judge()
  return rows.map(r=>({...r,bad:Math.round(['desk','phone'].filter(k=>r[k]).reduce((a,k)=>a+badness(r[k]),0)/Math.max(1,['desk','phone'].filter(k=>r[k]).length))})).sort((a,b)=>b.bad-a.bad||a.id.localeCompare(b.id))
}
