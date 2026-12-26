// B1982: what was found out about a square of the ground (its height, its street), kept some seconds: 2^bits by 2^bits squares,
// each in the place of its last bits, another one there pushes it out. Each is forgotten at its own time, from `keep` to 1.5
// `keep` seconds after it was asked: all forgotten at once, one picture every five seconds had to ask for every one anew.
// Pure, for the node tests.
export function memo(bits,keep,find){
  const side=1<<bits,mask=side-1,I=new Int32Array(side*side),J=new Int32Array(side*side),until=new Float64Array(side*side).fill(-Infinity),kept=new Array(side*side).fill(null)
  let seed=1
  // i, j: the square; now: seconds; x, y, z are handed on to find.
  return (i,j,now,x,z,y)=>{
    const k=(i&mask)<<bits|j&mask
    if(I[k]===i&&J[k]===j&&now<until[k])return kept[k]
    const v=find(x,z,y)
    seed=seed*16807%2147483647
    I[k]=i;J[k]=j;until[k]=now+keep*(1+seed/4294967294);kept[k]=v
    return v
  }
}
