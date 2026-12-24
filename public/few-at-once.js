// B1982: the game's start on an Xbox. Its browser asks for the game's thousand and more files at once, and some of them come
// out empty, so the game never began. Here they are fetched a few at a time first (server/module-list.mjs); that only puts
// them ready, nothing runs before its turn, and main.js then finds them all. Every other browser starts main.js by itself.
const together=24,tries=3
const fetched=url=>new Promise(done=>{
  const l=document.createElement('link');l.rel='modulepreload';l.href=url
  l.onload=()=>done(true);l.onerror=()=>done(false);document.head.append(l)
})
const files=await (await fetch('/modules')).json(),missing=[];let next=0
await Promise.all(Array.from({length:together},async()=>{
  while(next<files.length){const f=files[next++];if(!await fetched(new URL(f,import.meta.url).href))missing.push(f)}
}))
let tried=0;try{tried=Number(sessionStorage.getItem('startTries'))||0;sessionStorage.setItem('startTries',missing.length?tried+1:0)}catch{tried=tries}
if(missing.length)console.warn('start: did not load',missing.slice(0,5).join(' '),missing.length)
if(missing.length&&tried<tries)location.reload()
else for(const f of ['updates.js','main.js']){
  const s=document.createElement('script');s.type='module';s.src=new URL(f,import.meta.url).href;document.body.append(s)
}
