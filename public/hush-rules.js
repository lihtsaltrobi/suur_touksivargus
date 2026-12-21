// B1322: sounds behind houses. A house between the listener and a sound takes its highs and some of its loudness;
// two or more take more. Pure, for hush.js and the tests. A house is a building solid of city.js: its outline
// `line` ([x,z] points), and its box minX..maxZ.

// Whether segment a-b crosses segment c-d.
function cross(ax,az,bx,bz,cx,cz,dx,dz){
  const d1=(dx-cx)*(az-cz)-(dz-cz)*(ax-cx),d2=(dx-cx)*(bz-cz)-(dz-cz)*(bx-cx)
  const d3=(bx-ax)*(cz-az)-(bz-az)*(cx-ax),d4=(bx-ax)*(dz-az)-(bz-az)*(dx-ax)
  return (d1>0)!==(d2>0)&&(d3>0)!==(d4>0)
}
export function inside(line,x,z){
  let c=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){const p=line[i],q=line[j],a=p[0],b=p[1],u=q[0],v=q[1];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}
  return c
}
// Whether house h stands between (ax,az) and (bx,bz). A house with either end inside it does not count: a sound at a
// door or a listener in a doorway is not behind its walls.
export function blocks(h,ax,az,bx,bz){
  if(Math.max(ax,bx)<h.minX||Math.min(ax,bx)>h.maxX||Math.max(az,bz)<h.minZ||Math.min(az,bz)>h.maxZ)return false
  const l=h.line
  if(inside(l,ax,az)||inside(l,bx,bz))return false
  for(let i=1;i<l.length;i++)if(cross(ax,az,bx,bz,l[i-1][0],l[i-1][1],l[i][0],l[i][1]))return true
  return l.length>2&&cross(ax,az,bx,bz,l.at(-1)[0],l.at(-1)[1],l[0][0],l[0][1])
}
// How many of the houses stand between; counting stops at `most`.
export function walls(houses,ax,az,bx,bz,most=3){
  let n=0
  for(const h of houses)if(blocks(h,ax,az,bx,bz)&&++n>=most)break
  return n
}
// What n houses in between leave of a sound: its loudness and the highest frequency still heard (a low-pass, Hz).
// Low sounds bend round a house and go through walls; high ones do not.
export const damp=n=>n<=0?{level:1,hz:20000}:n===1?{level:.5,hz:1000}:n===2?{level:.32,hz:650}:{level:.22,hz:450}
