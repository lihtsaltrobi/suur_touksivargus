// B1935: the one byte range a request asks for: [first,last], undefined for the whole file (no or several
// ranges), null when it lies outside the file (416).
export function byteRange(header,size){
  const m=/^bytes=(\d*)-(\d*)$/.exec(header||'')
  if(!m||!m[1]&&!m[2])return
  const first=m[1]?+m[1]:Math.max(0,size-m[2]),last=m[1]&&m[2]?Math.min(+m[2],size-1):size-1
  return first<=last&&first<size?[first,last]:null
}
