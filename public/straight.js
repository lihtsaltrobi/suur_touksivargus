// B1982: the short way for a thing whose program and material are in place already. three.js r182 goes through all it knows
// for each thing drawn: which program it needs, the shadow maps, the lights, whether each of its shape's lists of numbers is
// the one the card was told of. Half the things of a picture come after one of the same material (the draws are put in runs
// for that, straight-rules.js), and of those only their place in the world and their shape differ. They are sent here by
// themselves: three matrices, whether they take shadows, the joints of a figure, the shape, the draw.
// What is needed of a shape is noted when three.js has drawn the thing (note), and used again only while all of it is the
// same: the program, the shape and its lists (stamp), its instances. Everything else goes three.js's own way, which
// finds the card as it left it: the shape it believes in place is put back first (leave).
import {T} from './art.js'
import {order,span,mirrors} from './straight-rules.js'
import {joints} from './fixed-slots.js'
import {pack} from './repeats.js'
import {testApi} from './game.js'

const stats={on:true,sorts:true,short:0,long:0}
// A list of numbers put into a shape, taken off it, or the shape thrown away: what was noted of it no longer holds.
const shape=T.BufferGeometry.prototype
for(const name of ['setIndex','setAttribute','deleteAttribute','dispose']){
  const own=shape[name]
  shape[name]=function(...q){this.stamp=(this.stamp||0)+1;return own.apply(this,q)}
}
export function straight(renderer){
  const gl=renderer.getContext(),{info,properties}=renderer,draw=renderer.renderBufferDirect
  const lit=new WeakMap(),shade=new WeakMap(),cells=new WeakMap(),words=new WeakMap(),range=[0,0]
  // What is in place now: made by three.js's last draw; material null: nothing to go by.
  const now={material:null,version:0,side:0,flip:false,camera:null,root:null,program:null,own:null,u:null}
  let bound=null,believed=null // the shape in place, and the one three.js put there last
  const bind=gl.bindVertexArray.bind(gl)
  gl.bindVertexArray=v=>{bound=believed=v;bind(v)}
  renderer.domElement.addEventListener('webglcontextrestored',()=>{bound=believed=null;now.material=null})
  const leave=()=>{now.material=null;if(bound!==believed){bound=believed;bind(believed)}}
  const wordsOf=program=>{
    let u=words.get(program)
    if(!u){
      const {modelViewMatrix,normalMatrix,modelMatrix,receiveShadow,bindMatrix,bindMatrixInverse,boneTexture}=program.getUniforms().map
      words.set(program,u={modelViewMatrix,normalMatrix,modelMatrix,receiveShadow,bindMatrix,bindMatrixInverse,boneTexture})
    }
    return u
  }
  function note(camera,root,geometry,material,object,group){
    if(material.isShaderMaterial||material.isSpriteMaterial||material.wireframe)return
    const own=properties.get(material),program=own.currentProgram,list=own.uniformsList
    if(list&&!list.packed)pack(list,own.uniforms)
    now.material=material;now.version=material.version;now.side=material.side;now.flip=mirrors(object.matrixWorld.elements)
    now.camera=camera;now.root=root;now.program=program;now.own=own;now.u=wordsOf(program)
    const {morphAttributes:m,index}=geometry
    if(!believed||!object.isMesh||object.isBatchedMesh||group||geometry.isInstancedBufferGeometry||m.position||m.normal||m.color)return
    let cell=cells.get(believed)
    if(!cell)cells.set(believed,cell={vao:believed,matrix:null,colour:null})
    // Instances of one shape share what the card knows of it, told anew for each: whose they are now.
    if(object.isInstancedMesh){cell.matrix=object.instanceMatrix;cell.colour=object.instanceColor}
    const kept=root===null?shade:lit
    let q=kept.get(object)
    if(!q)kept.set(object,q={program:null,geometry:null,stamp:0,index:null,type:0,bytes:0,cell:null})
    q.program=program;q.geometry=geometry;q.stamp=geometry.stamp;q.index=index;q.cell=cell
    if(index){q.bytes=index.array.BYTES_PER_ELEMENT;q.type=q.bytes===2?gl.UNSIGNED_SHORT:q.bytes===4?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE}
  }
  function short(camera,root,geometry,material,object){
    if(camera!==now.camera||root!==now.root||material.version!==now.version||material.side!==now.side)return false
    const q=(root===null?shade:lit).get(object)
    if(!q||q.program!==now.program||q.geometry!==geometry||q.stamp!==geometry.stamp||q.index!==geometry.index)return false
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
    u.modelViewMatrix?.setValue(gl,object.modelViewMatrix);u.normalMatrix?.setValue(gl,object.normalMatrix);u.modelMatrix?.setValue(gl,object.matrixWorld)
    const [from,n]=span(geometry,range)
    if(n<0)return true
    if(bound!==cell.vao)bind(bound=cell.vao)
    if(many){
      const {count}=object
      if(!count)return true
      if(q.index)gl.drawElementsInstanced(gl.TRIANGLES,n,q.type,from*q.bytes,count)
      else gl.drawArraysInstanced(gl.TRIANGLES,from,n,count)
      info.update(n,gl.TRIANGLES,count)
    }else{
      if(q.index)gl.drawElements(gl.TRIANGLES,n,q.type,from*q.bytes)
      else gl.drawArrays(gl.TRIANGLES,from,n)
      info.update(n,gl.TRIANGLES,1)
    }
    return true
  }
  renderer.renderBufferDirect=function(camera,root,geometry,material,object,group){
    if(now.material===material&&!group&&stats.on&&short(camera,root,geometry,material,object)){stats.short++;return}
    leave()
    const {calls}=info.render
    draw.call(this,camera,root,geometry,material,object,group)
    stats.long++
    if(info.render.calls===calls+1)note(camera,root,geometry,material,object,group)
  }
  // three.js forgets what is in place at the start and the end of a picture and with another target.
  for(const name of ['render','setRenderTarget']){
    const own=renderer[name]
    renderer[name]=function(...q){leave();try{return own.apply(this,q)}finally{leave()}}
  }
  renderer.setOpaqueSort((a,b)=>stats.sorts?order(a,b):a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.material.id-b.material.id||a.z-b.z||a.id-b.id)
}
testApi({straight:stats})
