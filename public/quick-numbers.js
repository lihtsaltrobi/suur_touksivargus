// B1982: what keeps the numbers of matrices and points quick; freeze.js brings it in before anything is drawn.
// The numbers of a matrix are read by code of its own here. V8 keeps a list of plain numbers as bare doubles until it passes
// through a place in the code that has also seen a list of the general kind; from then on it is of that kind itself, and each
// number put into it is an object in memory. A list that came from a worker (a tile's data) or was made with new Array(n) is of
// the general kind, and three.js reads such lists and the matrices with the same lines: Matrix4.clone, Vector3.setFromMatrixColumn
// and so on all go through fromArray. One roof read with Vector3.fromArray, and within seconds most matrices of the scene were
// slow for good: two thirds of them after joining, 55 kB of garbage a picture from multiplyMatrices alone on the Xbox.
// So: fromArray is for lists from elsewhere, never for the elements of a matrix (copy, or set upright.elements itself).
import {Matrix3,Matrix4,Texture,Vector3} from './vendor/three.module.min.js'
for(const M of [Matrix3,Matrix4])M.prototype.clone=function(){return new this.constructor().copy(this)}
const column=(v,e,i)=>{v.x=e[i];v.y=e[i+1];v.z=e[i+2];return v}
Vector3.prototype.setFromMatrixColumn=function(m,i){return column(this,m.elements,i*4)}
Vector3.prototype.setFromMatrix3Column=function(m,i){return column(this,m.elements,i*3)}
// The same for the fields of an object: once a field has held something that is no number, V8 makes a new object for each fraction
// written into it, in all things of the class. A texture is asked for its size before its picture is there (the WebGPU renderer
// does, as it starts), and three.js puts the answer, twice undefined, into a Vector3 it keeps for that: from then on x and y
// of every Vector3 in the game cost 12 bytes a write. The answer goes into a thing of its own here.
const size={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
for(const [k,of] of [['width','x'],['height','y'],['depth','z']])Object.defineProperty(Texture.prototype,k,{configurable:true,get(){return this.source.getSize(size)[of]}})
// Math.hypot is a call out of the compiled code and an object for its answer, some 1700 times a picture; the root of the sum is
// neither. The last digit may differ, and a sum over 1e308, which no distance here comes near.
const hypot=Math.hypot
Math.hypot=function(a,b,c){const n=arguments.length;return n===2?Math.sqrt(a*a+b*b):n===3?Math.sqrt(a*a+b*b+c*c):hypot.apply(Math,arguments)}
