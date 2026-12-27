// B1982: where the standing cars of a tile are, in one row of numbers. Some 750 of them stand on nine tiles, and three modules
// (parked-real.js, contact.js, stickers.js) went to each car, wherever it lay in the memory, to learn that it is far away. Now
// they read the numbers and go only to those that are near. Pure, for the node tests.

// {cars, x, z: those of t.standing and then of t.decked; ground: how many are of the first; busy: 1 for each that parked-real.js
// has to look at whatever its distance (every one of a new row), awake: how many such}. The row is made anew when a list is
// another, or longer or shorter, and when a car has come or gone (parked-cars.js shift() counts t.shifts).
export function parkedRow(t){
  const a=t.standing,b=t.decked,na=a?a.length:0,nb=b?b.length:0,old=t.parkedRow
  if(old&&old.a===a&&old.b===b&&old.ground===na&&old.cars.length===na+nb&&old.shifts===t.shifts)return old
  const cars=a?a.slice():[];if(b)for(const q of b)cars.push(q)
  const n=cars.length,x=new Float64Array(n),z=new Float64Array(n)
  for(let i=0;i<n;i++){x[i]=cars[i].x;z[i]=cars[i].z}
  return t.parkedRow={a,b,shifts:t.shifts,ground:na,cars,x,z,busy:new Uint8Array(n).fill(1),awake:n}
}
// Whether a car of the row goes on being looked at from afar too.
export function keepBusy(row,i,busy){
  if(!!row.busy[i]!==busy){row.busy[i]=busy?1:0;row.awake+=busy?1:-1}
}
