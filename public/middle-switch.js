// B2154: whether the city's middle level (middle.js) is on, and the picture that says which pixels are its own (middle-rules.js aims): what the
// skyline (skyline.js) has to know of it, which the middle level itself is made after.
// On; on a phone (B2447: the country ended at 600 m there) only where the browser tells of more than `room` GB of memory: ?middle=1 turns it on, ?middle=0 off anywhere; for good in one browser: localStorage middle = 1 or 0.
export const room=4
export const chosen=(search,kept,coarse,memory)=>{const asked=/[?&]middle=([01])\b/.exec(search||'')?.[1]??(/^[01]$/.test(kept??'')?kept:null);return asked===null?!coarse||memory>room:asked==='1'}
export const middleOn=(()=>{let search='',kept=null;try{search=location.search;kept=localStorage.getItem('middle')}catch{}return typeof document!=='undefined'&&chosen(search,kept,!!globalThis.matchMedia?.('(pointer:coarse)').matches,navigator.deviceMemory)})()
export const shares={value:null}
