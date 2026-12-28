// A small uncompressed one-band GeoTIFF of floats, as the Land Board's WCS sends: at(column,row).
export function tiff(w,h,at){
  const buf=Buffer.alloc(128+w*h*4),tags=[[256,w],[257,h],[258,32],[259,1],[273,128],[279,w*h*4],[339,3]]
  buf.write('II');buf.writeUInt16LE(42,2);buf.writeUInt32LE(8,4);buf.writeUInt16LE(tags.length,8)
  tags.forEach(([tag,value],i)=>{const p=10+12*i;buf.writeUInt16LE(tag,p);buf.writeUInt16LE(4,p+2);buf.writeUInt32LE(1,p+4);buf.writeUInt32LE(value,p+8)})
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)buf.writeFloatLE(at(i,j),128+(j*w+i)*4)
  return buf
}
