// B1710: a part that never moves against what it hangs on (a figure's welded limb, its eyelids, a walker's skinned
// mesh) keeps the matrix it has: three.js r182 then no longer composes it again on every frame's walk, and its world
// matrix still follows the joint it hangs on. One that is moved after all calls updateMatrix() (person-art.js pupils).
// freeze.js's dev check also looks at these. No imports, so weld.js and the tests can use it.
export const kept=new WeakSet()
export function still(o){
  o.updateMatrix();o.matrixAutoUpdate=false;kept.add(o)
  return o
}
