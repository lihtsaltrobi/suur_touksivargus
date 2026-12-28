// B1982: the middle of the box round a house's outline. Each hand-built place asks for it of every house of a tile being
// built, to tell whether the house is one of its own: two numbers, without the four lists made for them before. The same
// object each time, so take x and z out of it at once.
const at={x:0,z:0}
export function middleOf(line){
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(let i=0;i<line.length;i++){
    const p=line[i],x=p[0],z=p[1]
    if(x<a)a=x
    if(x>b)b=x
    if(z<c)c=z
    if(z>d)d=z
  }
  at.x=(a+b)/2;at.z=(c+d)/2;return at
}
