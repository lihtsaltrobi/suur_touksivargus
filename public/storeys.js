// B1431: a mapped building's height from its OSM tags, shared by the live Overpass houses (server/geo.mjs) and the
// station pack (tools/pack-stations.mjs); tools/extract-cities.py does the same in Python. A shed, garage, kiosk or
// greenhouse taller than 6 m is a slip of the keyboard (Jõgeva's shed by Selver says height=25 for one storey,
// meaning 2.5) and stood as a 25 m tower beside the platform, so it gets its storeys' height instead.
export const small=/^(shed|garage|garages|carport|greenhouse|kiosk|hut|toilets)$/
export function storeys(tags={},fallback=6.4){
  const levels=parseFloat(tags['building:levels']),h=parseFloat(tags.height)||levels*3.2||fallback
  const sane=small.test(tags.building)&&h>6?(levels>0&&levels<=2?levels*3.2:3):h
  return Math.round(Math.max(2,Math.min(sane,70))*10)/10
}
// The mean of a ring's corners (the closing point once), where server/geo.mjs looks for a height fix.
export function corners(line){
  const n=line.length-(String(line[0])===String(line.at(-1))?1:0)
  return line.slice(0,n).reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0])
}
