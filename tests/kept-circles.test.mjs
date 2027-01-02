// B2423: asking a long list of kept circles by squares says the same as asking each of them, also while the list grows.
import test from 'node:test'
import assert from 'node:assert/strict'
import {among} from '../public/roadway.js'

const plain=(l,x,z)=>l.some(([a,b,r])=>r>0&&(x-a)**2+(z-b)**2<r*r)
test('the same answer by squares as one by one, far from the middle too, for big circles and none',()=>{
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647
  for(const [X,Z] of [[0,0],[-113576,48680],[196381,-384]]){
    const list=[]
    for(let k=0;k<700;k++){
      list.push([X+(rnd()-.5)*320,Z+(rnd()-.5)*320,k%97===0?60+rnd()*30:k%50===0?0:k%51===0?undefined:.5+rnd()*9])
      if(k%70&&k>30)continue
      for(let i=0;i<400;i++){const x=X+(rnd()-.5)*420,z=Z+(rnd()-.5)*420;assert.equal(among(list,x,z),plain(list,x,z),[k,x,z].join(' '))}
    }
    list.length=300
    for(let i=0;i<400;i++){const x=X+(rnd()-.5)*420,z=Z+(rnd()-.5)*420;assert.equal(among(list,x,z),plain(list,x,z))}
  }
  assert.equal(among(undefined,1,1),false);assert.equal(among([],1,1),false)
})
