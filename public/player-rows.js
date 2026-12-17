// B1427: version 1. Never reorder these fields. Keep occasional and future
// fields as named extras, and a new arrival without a position as an object.
// Every tick stands alone, even after skipped frames or a reconnect.
const fields=['id','room','x','y','z','a','look','name','ride','health','swimming',
  'wear','tyres','dirt','weapon','aim','climb','cab','patrol','fall','carry','moving']
const common=new Set(fields)

export function playerRow(p){
  if(!fields.every(k=>p[k]!==undefined&&Object.prototype.propertyIsEnumerable.call(p,k)))return p
  const row=fields.map(k=>p[k])
  // Only public properties, just as in JSON.stringify(p). uid and active stay private.
  const extra={}
  for(const k of Object.keys(p))if(!common.has(k)&&p[k]!==undefined)extra[k]=p[k]
  row.push(extra)
  return row
}

export function readPlayerRow(row){
  if(!Array.isArray(row))return row
  const p={}
  for(let i=0;i<fields.length;i++)p[fields[i]]=row[i]
  return Object.assign(p,row[fields.length])
}
