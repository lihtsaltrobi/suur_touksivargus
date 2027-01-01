// B1982: the short way for a thing whose program and material are in place already. three.js r182 goes through all it knows
// for each thing drawn: which program it needs, the shadow maps, the lights, whether each of its shape's lists of numbers is
// the one the card was told of. Half the things of a picture come after one of the same material (the draws are put in runs
// for that, straight-rules.js), and of those only their place in the world and their shape differ. They are sent here by
// themselves: three matrices, whether they take shadows, the joints of a figure, the shape, the draw. Another paint, where three.js
// has drawn this very thing with it before, goes a way in between (next-paint.js).
// What is needed of a shape is noted when three.js has drawn the thing (note), and used again only while all of it is the
// same: the program, the shape and its lists (stamp), its instances. Everything else goes three.js's own way, which
// finds the card as it left it: the shape it believes in place is put back first (leave).
import './stamps.js'
import {order,behind,span,mirrors,runs} from './straight-rules.js'
import {turns} from './turns.js'
import {joints} from './fixed-slots.js'
import {pack,given} from './repeats.js'
import {nextPaint,words as wordsIn} from './next-paint.js'
import {testApi} from './game.js'

const stats={on:true,paints:true,sorts:true,turns:true,short:0,next:0,long:0,turned:0}
export function straight(renderer){
  const gl=renderer.getContext(),{info,properties}=renderer,draw=renderer.renderBufferDirect,turn=turns(properties),paint=nextPaint(renderer,given)
  const lit=new WeakMap(),shade=new WeakMap(),cells=new WeakMap(),words=new WeakMap(),range=[0,0]
  // What is in place now: made by three.js's last draw; material null: nothing to go by.
  const now={material:null,version:0,side:0,flip:false,camera:null,root:null,program:null,own:null,u:null}
  let bound=null,believed=null // the shape in place, and the one three.js put there last
  let last=-1,other=false // the paint three.js drew with last, and whether another has been put in place since
  const bind=gl.bindVertexArray.bind(gl)
  gl.bindVertexArray=v=>{bound=believed=v;bind(v)}
  renderer.domElement.addEventListener('webglcontextrestored',()=>{bound=believed=null;now.material=null})
  const leave=()=>{now.material=null;if(bound!==believed){bound=believed;bind(believed)}}
  const wordsOf=program=>{
    let u=words.get(program)
    if(!u)words.set(program,u=wordsIn(program.getUniforms().map))
    return u
  }
  function note(camera,root,geometry,material,object,group){
    paint.told(camera,root,material)
    if(material.isShaderMaterial||material.wireframe)return
    const own=properties.get(material),program=own.currentProgram,list=own.uniformsList
    if(list&&!list.packed)pack(list,own.uniforms)
    if(!object.isSprite)now.material=material // (each is held by a point of its own)
    now.version=material.version;now.side=material.side;now.flip=mirrors(object.matrixWorld.elements)
    if(root!==null)runs(material,object,program)
    now.camera=camera;now.root=root;now.program=program;now.own=own;now.u=wordsOf(program)
    const {morphAttributes:m,index}=geometry
    if(!believed||!object.isMesh&&!object.isSprite||object.isBatchedMesh||group||geometry.isInstancedBufferGeometry||m.position||m.normal||m.color)return
    let cell=cells.get(believed)
    if(!cell)cells.set(believed,cell={vao:believed,matrix:null,colour:null})
    // Instances of one shape share what the card knows of it, told anew for each: whose they are now.
    if(object.isInstancedMesh){cell.matrix=object.instanceMatrix;cell.colour=object.instanceColor}
    const kept=root===null?shade:lit
    let q=kept.get(object)
    if(!q)kept.set(object,q={material:null,program:null,u:null,geometry:null,stamp:0,index:null,order:0,type:0,bytes:0,cell:null})
    q.material=material;q.program=program;q.u=now.u;q.geometry=geometry;q.stamp=geometry.stamp;q.index=index;q.cell=cell
    // (Lists of points are sent with the shape; the order of its corners only on three.js's own way: written anew it goes that way once.)
    if(index){q.order=index.version;q.bytes=index.array.BYTES_PER_ELEMENT;q.type=q.bytes===2?gl.UNSIGNED_SHORT:q.bytes===4?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE}
  }
  function short(camera,root,geometry,material,object){
    if(camera!==now.camera||root!==now.root||material.version!==now.version||material.side!==now.side)return false
    const q=(root===null?shade:lit).get(object)
    if(!q||q.program!==now.program||q.geometry!==geometry||q.stamp!==geometry.stamp||q.index!==geometry.index||q.index!==null&&q.order!==q.index.version)return false
    const {cell}=q,many=object.isInstancedMesh===true,{u,own}=now
    if(many&&(cell.matrix!==object.instanceMatrix||cell.colour!==object.instanceColor))return false
    if(mirrors(object.matrixWorld.elements)!==now.flip)return false
    if(object.isSkinnedMesh){
      const bones=object.skeleton.boneTexture
      if(!bones||!joints.textures||!u.boneTexture)return false
      u.bindMatrix?.setValue(gl,object.bindMatrix);u.bindMatrixInverse?.setValue(gl,object.bindMatrixInverse)
      u.boneTexture.setValue(gl,bones,joints.textures)
    }
    if(own.receiveShadow!==object.receiveShadow){own.receiveShadow=object.receiveShadow;u.receiveShadow?.setValue(gl,object.receiveShadow)}
    place(q,u,geometry,object)
    return true
  }
  // Where it stands, its shape, the draw.
  function place(q,u,geometry,object){
    u.modelViewMatrix?.setValue(gl,object.modelViewMatrix);u.normalMatrix?.setValue(gl,object.normalMatrix);u.modelMatrix?.setValue(gl,object.matrixWorld)
    const {cell}=q,[from,n]=span(geometry,range)
    if(n<0)return
    if(bound!==cell.vao)bind(bound=cell.vao)
    if(object.isInstancedMesh===true){
      const {count}=object
      if(!count)return
      if(q.index)gl.drawElementsInstanced(gl.TRIANGLES,n,q.type,from*q.bytes,count)
      else gl.drawArraysInstanced(gl.TRIANGLES,from,n,count)
      info.update(n,gl.TRIANGLES,count)
    }else{
      if(q.index)gl.drawElements(gl.TRIANGLES,n,q.type,from*q.bytes)
      else gl.drawArrays(gl.TRIANGLES,from,n)
      info.update(n,gl.TRIANGLES,1)
    }
  }
  // Another paint than the one in place, which three.js has drawn this thing with before.
  function next(camera,root,geometry,material,object){
    const q=(root===null?shade:lit).get(object)
    if(!q||q.material!==material||q.geometry!==geometry||q.stamp!==geometry.stamp||q.index!==geometry.index||q.index!==null&&q.order!==q.index.version)return false
    const {cell}=q
    if(object.isInstancedMesh===true&&(cell.matrix!==object.instanceMatrix||cell.colour!==object.instanceColor))return false
    const own=properties.get(material),{program,u}=q
    if(own.currentProgram!==program&&turn(material,object,geometry))stats.turned++
    if(own.currentProgram!==program||!paint.may(camera,root,material,own))return false
    const flip=object.isMesh===true&&mirrors(object.matrixWorld.elements)
    other=true
    paint.put(camera,root,material,object,own,u)
    renderer.state.setMaterial(material,flip)
    now.material=object.isSprite?null:material;now.version=material.version;now.side=material.side;now.flip=flip
    now.camera=camera;now.root=root;now.program=program;now.own=own;now.u=u
    place(q,u,geometry,object)
    return true
  }
  renderer.renderBufferDirect=function(camera,root,geometry,material,object,group){
    if(now.material===material&&!group&&stats.on&&short(camera,root,geometry,material,object)){stats.short++;return}
    if(!group&&stats.on&&stats.paints&&stats.turns&&next(camera,root,geometry,material,object)){stats.next++;return}
    leave()
    // three.js passes over the values of the paint it drew with last: it is made to look at them once more.
    if(other&&material.id===last)renderer.state.useProgram(null)
    if(stats.turns&&turn(material,object,geometry))stats.turned++
    const {calls}=info.render
    draw.call(this,camera,root,geometry,material,object,group)
    stats.long++;last=material.id;other=false
    if(info.render.calls===calls+1)note(camera,root,geometry,material,object,group)
  }
  // three.js forgets what is in place at the start and the end of a picture and with another target.
  for(const name of ['render','setRenderTarget']){
    const own=renderer[name]
    renderer[name]=function(...q){leave();paint.forget();try{return own.apply(this,q)}finally{leave();paint.forget()}}
  }
  renderer.setOpaqueSort((a,b)=>stats.sorts?order(a,b):a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.material.id-b.material.id||a.z-b.z||a.id-b.id)
  renderer.setTransparentSort?.(behind)
}
testApi({straight:stats})
