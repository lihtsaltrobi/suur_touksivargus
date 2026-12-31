// B2184: one number out of many shots at the billiard table. tests/billiards.test.mjs works it out in Node, dev/billiards-check.mjs in the browsers: it is
// the same everywhere or somebody would see the balls in other places. Stands alone: it is sent into a page as it is.
export const SHOTS=400,PROOF=-405047981
export async function proof([base,shots]){
  const {Table,A,B,R,GRID,TURN,HZ}=await import(base+'sim.js'),{empty,act,free}=await import(base+'rules.js');let n=11;const rand=()=>(n=n*16807%2147483647)/2147483647
  const rack=()=>{const t=empty();act(t,{key:'a',id:1,name:'A'},{open:{mode:'free'}},0,rand);return t.b}
  const some=()=>{const b=Array(32).fill(null);for(let i=0;i<16;i++)for(let k=0;k<60;k++){const u=Math.round((rand()*2-1)*(A-R)*GRID),v=Math.round((rand()*2-1)*(B-R)*GRID);if(!i||free(b,u,v,'any')&&(b[0]-u)**2+(b[1]-v)**2>(2*R*GRID+20)**2){b[i*2]=u;b[i*2+1]=v;break}}return b}
  const t=new Table();let sum=0,steps=0;const start=performance.now()
  for(let i=0;i<shots;i++){t.lay(i%2?some():rack()).strike({a:Math.floor(rand()*TURN),p:1+Math.floor(rand()*100),x:Math.floor(rand()*71)-35,y:Math.floor(rand()*71)-35});t.run();steps+=t.steps;for(const q of [...t.places(),...t.down,t.steps])sum=(sum*31+(q??77777))%1000000007}
  return {sum,seconds:Math.round(steps/HZ),ms:Math.round((performance.now()-start)/shots*100)/100}
}
