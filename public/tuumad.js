// B1982: a sum for one processor, for asking how many of them a browser really gets (navigator.hardwareConcurrency says
// how many the machine has): as many of these workers at once as wanted, each says how long its own took.
self.onmessage=e=>{const t=performance.now();let s=0;for(let i=0;i<e.data;i++)s+=i*1.0001%7;self.postMessage([performance.now()-t,s])}
