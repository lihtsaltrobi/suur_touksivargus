import {isWebGPU} from './renderer-rules.js'
// B1837: reading a few pixels of the drawn frame back without ever waiting for the graphics card, for exposure.js and
// flare.js. copy() has the card put the patches into a buffer of its own and sets a fence behind them; take() gives them
// a few frames later. Chrome hands such a buffer over at once only when it was written once, then fenced, and not
// touched again before it is read: otherwise the read waits until all that is queued is drawn (27 to 59 ms on one
// computer). So the fence's state is asked, which Chrome has at hand, instead of a wait of no length; the bytes are
// taken in the frame after the one that saw it passed; and two buffers take turns, so none is written in the frame that
// read it. Each is made just before it is first written: making one counts as writing it.
// B1676: under WebGPU the same from the canvas's picture, which is still this frame's until the task ends.
const spare=()=>({name:null,size:0})
export function readback(){
  let on=null
  const by=renderer=>on??=isWebGPU(renderer)?onWebGPU():onWebGL()
  return {
    get busy(){return !!on?.busy},
    forget(){on?.forget()},
    take(){return on?.take()??null},
    copy(renderer,patches){return by(renderer).copy(renderer,patches)}
  }
}
// A copied row starts at a multiple of 256 bytes, so a patch of 6 pixels takes one such row for each of its own.
const ROW=256
export function onWebGPU(){
  let buffer=null,size=0,state='',list=[],swapped=false,bytes=null,turn=0
  return {
    get busy(){return state!==''},
    forget(){buffer=null;size=0;state='';turn++},
    take(){
      if(state!=='there')return null
      const from=new Uint8Array(buffer.getMappedRange());let at=0,row=0
      // The patches' rows from the bottom up, red first, as WebGL gives them.
      for(const [,,w,h] of list){
        for(let y=h-1;y>=0;y--)for(let x=0;x<w;x++){const i=row+y*ROW+4*x;bytes[at++]=from[i+(swapped?2:0)];bytes[at++]=from[i+1];bytes[at++]=from[i+(swapped?0:2)];bytes[at++]=from[i+3]}
        row+=h*ROW
      }
      buffer.unmap();state='';return bytes
    },
    copy(renderer,patches){
      if(state||!patches.length||renderer.getRenderTarget()!==null)return false
      if(patches.some(q=>q[2]*4>ROW))throw new Error('readback: a patch wider than 64 pixels')
      const {device}=renderer.backend,texture=renderer.getContext().getCurrentTexture(),rows=patches.reduce((n,q)=>n+q[3],0),count=patches.reduce((n,q)=>n+q[2]*q[3]*4,0)
      swapped=texture.format.startsWith('bgra');list=patches.map(q=>[...q])
      if(bytes?.length!==count)bytes=new Uint8Array(count)
      if(size!==rows*ROW){buffer?.destroy();size=rows*ROW;buffer=device.createBuffer({size,usage:9})} // COPY_DST | MAP_READ
      const encoder=device.createCommandEncoder();let row=0
      for(const [x,y,w,h] of list){encoder.copyTextureToBuffer({texture,origin:{x,y:texture.height-y-h}},{buffer,offset:row,bytesPerRow:ROW},{width:w,height:h});row+=h*ROW}
      device.queue.submit([encoder.finish()])
      const mine=++turn;state='asked'
      buffer.mapAsync(1).then(()=>{if(turn===mine)state='there'},()=>{if(turn===mine){state='';buffer=null;size=0}}) // MAP_MODE_READ
      return true
    }
  }
}
function onWebGL(){
  let gl=null,buffers=[spare(),spare()],turn=0,fence=null,passed=false,bytes=null
  return {
    get busy(){return !!fence},
    // The graphics were taken away and given back (webglcontextrestored): the old fence never passes.
    forget(){gl=fence=bytes=null;buffers=[spare(),spare()];passed=false},
    // The copied patches one after another (the same array each time), once; null while they are not there yet.
    take(){
      if(!fence)return null
      if(!passed){passed=gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED;return null}
      gl.deleteSync(fence);fence=null;passed=false
      const PACK=gl.PIXEL_PACK_BUFFER
      gl.bindBuffer(PACK,buffers[turn].name);gl.getBufferSubData(PACK,0,bytes);gl.bindBuffer(PACK,null)
      turn=1-turn
      return bytes
    },
    // patches: [x, y, w, h] in drawing-buffer pixels from the bottom left, of the screen itself as it was just drawn. False
    // while an earlier copy is on its way or a picture beside the screen is bound. three.js is told of the binding
    // through its own state; asking WebGL what is bound is what this spares.
    copy(renderer,patches){
      if(fence||!patches.length||renderer.getRenderTarget()!==null)return false
      gl??=renderer.getContext()
      let size=0;for(const q of patches)size+=q[2]*q[3]*4
      const PACK=gl.PIXEL_PACK_BUFFER,b=buffers[turn]
      if(bytes?.length!==size)bytes=new Uint8Array(size)
      renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
      b.name??=gl.createBuffer();gl.bindBuffer(PACK,b.name)
      if(b.size!==size){b.size=size;gl.bufferData(PACK,size,gl.STREAM_READ)}
      let at=0
      for(const [x,y,w,h] of patches){gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,at);at+=w*h*4}
      gl.bindBuffer(PACK,null)
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      return true
    }
  }
}
// The renderer's WebGL2 context, or null where there is none (WebGPU).
export const webgl2=renderer=>{const gl=renderer?.getContext?.();return gl&&typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext?gl:null}
// What the screen is read from: that context, or under WebGPU (B1676) the canvas's size under the same names; else null.
export const surface=renderer=>isWebGPU(renderer)?{get drawingBufferWidth(){return renderer.domElement.width},get drawingBufferHeight(){return renderer.domElement.height}}:webgl2(renderer)
