// B1982: the numbers of a matrix are read by code of its own. V8 keeps a list of plain numbers as bare doubles until it passes
// through a place in the code that has also seen a list of the general kind; from then on it is of that kind itself, and each
// number put into it is an object in memory. A list that came from a worker (a tile's data) or was made with new Array(n) is of
// the general kind, and three.js reads such lists and the matrices with the same lines: Matrix4.clone, Vector3.setFromMatrixColumn
// and so on all go through fromArray. One roof read with Vector3.fromArray, and within seconds most matrices of the scene were
// slow for good: two thirds of them after joining, 55 kB of garbage a picture from multiplyMatrices alone on the Xbox.
// So: fromArray is for lists from elsewhere, never for the elements of a matrix (copy, or set upright.elements itself).
import {Matrix3,Matrix4,Vector3} from './vendor/three.module.min.js'
for(const M of [Matrix3,Matrix4])M.prototype.clone=function(){return new this.constructor().copy(this)}
const column=(v,e,i)=>{v.x=e[i];v.y=e[i+1];v.z=e[i+2];return v}
Vector3.prototype.setFromMatrixColumn=function(m,i){return column(this,m.elements,i*4)}
Vector3.prototype.setFromMatrix3Column=function(m,i){return column(this,m.elements,i*3)}
