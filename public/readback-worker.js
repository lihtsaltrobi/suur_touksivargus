// B1982: small pictures of the screen into bytes, beside the game (readback.js): the wait for the graphics is this thread's.
let g=null
self.onmessage=e=>{
  const {turn,maps}=e.data
  let size=0,wide=0,high=0;for(const b of maps){size+=b.width*b.height*4;wide=Math.max(wide,b.width);high=Math.max(high,b.height)}
  if(!g||g.canvas.width<wide||g.canvas.height<high){g=new OffscreenCanvas(wide,high).getContext('2d',{willReadFrequently:true});g.globalCompositeOperation='copy'}
  const bytes=new Uint8Array(size);let at=0
  for(const b of maps){
    const w=b.width,h=b.height;g.drawImage(b,0,0);b.close()
    const from=g.getImageData(0,0,w,h).data
    // The rows from the bottom up, as WebGL gives them.
    for(let y=h-1;y>=0;y--){bytes.set(from.subarray(y*w*4,(y+1)*w*4),at);at+=w*4}
  }
  self.postMessage({turn,bytes},[bytes.buffer])
}
