// B2425: public/curve-rules.js, and the pieces of a road cut to one another across its bends (road-bends.js mitres()).
import test from 'node:test'
import assert from 'node:assert/strict'
import {curve,turns,bendsOn,FREE,STRAIGHT} from '../public/curve-rules.js'
import {mitres} from '../public/road-bends.js'
import {layStreets} from '../public/street-job-rules.js'

const deg=180/Math.PI,most=line=>Math.max(0,...turns(line).turn.slice(1,-1).map(v=>Math.abs(v)*deg))
const arc=(R,l,n,from=0)=>Array.from({length:n},(_,k)=>[R*Math.sin(from+k*l/R),R*(1-Math.cos(from+k*l/R))])
const off=(p,l)=>{let d=Infinity;for(let k=1;k<l.length;k++){const [a,b]=l[k-1],[u,v]=l[k],L=(u-a)**2+(v-b)**2||1,f=Math.max(0,Math.min(1,((p[0]-a)*(u-a)+(p[1]-b)*(v-b))/L));d=Math.min(d,Math.hypot(p[0]-a-(u-a)*f,p[1]-b-(v-b)*f))}return d}

test('a bend of 300 m radius mapped every 60 m comes back as that bend',()=>{
  const nodes=arc(300,60,7),{line,at}=curve(nodes,{fixed:()=>true})
  assert.ok(most(line)<2.3,'turn '+most(line))
  assert.ok(Math.max(...line.slice(at[1],at[5]).map(([x,z])=>Math.abs(Math.hypot(x,z-300)-300)))<.15)
  nodes.forEach((p,k)=>assert.deepEqual(line[at[k]],p))
})
test('a straight, a real corner and a line of two nodes stay the very same',()=>{
  for(const line of [[[0,0],[80,0]],[[0,0],[80,0],[200,.1]],[[0,0],[50,0],[50,50]]])assert.equal(curve(line).line,line)
})
test('a long straight before a bend stays straight to within half a metre',()=>{
  const nodes=[[-900,0],[-400,0],...arc(400,50,6)],{line,at}=curve(nodes)
  assert.ok(Math.max(...line.slice(0,at[2]).map(([,z])=>Math.abs(z)))<.6);assert.ok(most(line)<2.3)
})
test('a roundabout becomes round; where it is cut in two its halves meet in one direction',()=>{
  const ring=arc(16,2*Math.PI*16/10,11);ring[10]=ring[0].slice()
  const fix=l=>l.map(p=>[...p,true]),a=ring.slice(0,6),b=ring.slice(5)
  const c=curve(a,{before:fix(ring.slice(7,10)),after:fix(ring.slice(6,9)),fixed:()=>true}).line,d=curve(b,{before:fix(ring.slice(2,5)),after:fix(ring.slice(1,4)),fixed:()=>true}).line
  const all=[...c,...d.slice(1)];assert.ok(all.every(([x,z])=>Math.abs(Math.hypot(x,z-16)-16)<.12))
  assert.ok(most([...all,c[1]])<8,'turn '+most([...all,c[1]]))
})
test('two ways that go on into each other leave their node in one direction, and it stays',()=>{
  const nodes=arc(200,40,9),A=nodes.slice(0,5),B=nodes.slice(4),tag=l=>l.map(p=>[...p,false])
  const a=curve(A,{after:tag(B.slice(1,4))}).line,b=curve(B,{before:tag(A.slice(1,4))}).line
  assert.deepEqual(a.at(-1),nodes[4]);assert.deepEqual(b[0],nodes[4])
  assert.ok(most([...a,...b.slice(1)])<2.5,'turn '+most([...a,...b.slice(1)]))
})
test('beside a bridge the road takes the turn, a node that nobody shares moves half a metre at most',()=>{
  const line=[[0,0],[60,0],[120,8],[180,24]],c=curve(line,{after:[[240,48,true]],straight:2})
  const end=c.line.slice(-2),d=Math.atan2(end[1][1]-end[0][1],end[1][0]-end[0][0])*deg,bridge=Math.atan2(24,60)*deg
  assert.ok(Math.abs(d-bridge)<1.2,d+' '+bridge)
  line.forEach((p,k)=>assert.ok(Math.hypot(c.line[c.at[k]][0]-p[0],c.line[c.at[k]][1]-p[1])<.51))
})
test('the same line gives the same curve, and the curve stays near the map',()=>{
  const line=[[0,0],[35,4],[80,3],[120,20],[190,61],[205,80],[215,110]],a=curve(line).line
  assert.deepEqual(a,curve(line).line);assert.ok(a.every(p=>off(p,line)<2.6));assert.ok([FREE,STRAIGHT].every(Number.isFinite))
})
test('the pieces of a bend are cut to one another: both sides of a joint have the same points',()=>{
  const {line}=curve(arc(120,30,6)),m=mitres(line,12);assert.ok(m)
  for(let k=1;k<line.length-1;k++){
    assert.ok(m[k],'node '+k)
    const side=(i,end,s)=>{const [x,z]=line[i-1],[u,v]=line[i],l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l,e=end?l+s*m[i]:-s*m[i-1];return [x+dx*e+dz*s,z+dz*e-dx*s]}
    for(const s of [-9,-3.5,3.5,9]){const p=side(k,true,s),q=side(k+1,false,s);assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6)}
  }
  assert.equal(mitres([[0,0],[50,0],[50,50]],12),null)
})
test('the asphalt of a bend has no gap and its dashes come every ten metres',()=>{
  const {line}=curve(arc(120,30,8).map(([x,z])=>[x-90,z-20]))
  const way={line,width:7,name:'',beside:null},t={x:0,z:0,ways:[way],reach:[],forks:[],areas:[],grades:[],rails:[],trams:[],lots:[],tracks:[],free:[],solids:[],snow:false,season:'suvi'}
  const it=layStreets(t);let r;do r=it.next();while(!r.done)
  const s=r.value.surface,pos=s.attributes[0][2],rank=s.attributes.find(a=>a[0]==='rank')[2],slush=s.attributes.find(a=>a[0]==='slush')[2]
  let dashes=0,road=0;const at=(k,i)=>pos[s.index[k]*3+i]
  const length=line.reduce((q,p,k)=>k?q+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
  for(let k=0;k<s.index.length;k+=3){
    const a=Math.abs((at(k+1,0)-at(k,0))*(at(k+2,2)-at(k,2))-(at(k+1,2)-at(k,2))*(at(k+2,0)-at(k,0)))/2,c=[(at(k,0)+at(k+1,0)+at(k+2,0))/3,(at(k,2)+at(k+1,2)+at(k+2,2))/3]
    if(slush[s.index[k]]===3&&off(c,line)<.5)dashes+=a
    else if(Math.abs(slush[s.index[k]])<=1)road+=a
  }
  assert.ok(Math.abs(road/(length*7)-1)<.01,'asphalt '+road/(length*7));assert.ok(Math.abs(dashes/(length*.4*.15)-1)<.08,'dashes '+dashes/(length*.4*.15));assert.ok(rank.length)
})
test('a street bends on over the nodes of a curve, not over a corner, a straight node or an end',()=>{
  const {line}=curve([[0,0],[60,0],[118,10],[172,30]],{}),on=line.map((_,k)=>bendsOn(line,k))
  assert.ok(line.length>6);assert.equal(on[0],false);assert.equal(on.at(-1),false);assert.ok(on.filter(Boolean).length>4,on.join())
  assert.equal(bendsOn([[0,0],[50,0],[100,0]],1),false);assert.equal(bendsOn([[0,0],[50,0],[90,30]],1),false);assert.equal(bendsOn([[0,0],[5,0],[5,0]],1),false)
})
