// B2118: nine kinds of player over four months (they stop after two) in the five directions: node dev/fame-sim.mjs. Prints a table; no game is started.
import {acts,done,scores,keys,sides} from '../public/fame-rules.js'
const DAY=864e5,types={
 'Aus töötaja':{parcel:6,taxi:4,desk:2,haul:1,waste:1,careful:2,speeding:.3},
 'Varas':{theft:3,burglary:1,shoplifting:1,salakaup:3,speeding:2,arrest:.7,fine:1,resist:.4},
 'Ärimees':{business:2,dividend:1,desk:1,fine:.1,project:.2,'gift-send':.3,insurance:.5},
 'Kuulsus':{race:2,rap:.4,standup:1,clip:4,singalong:.5,turniir:.1,speeding:1},
 'Abivalmis':{care:2,hitch:3,favour:2,chores:2,thief:.3,kevadtuli:.05,careful:2},
 'Kõigega tegeleja':{parcel:1,taxi:1,race:.5,theft:.3,salakaup:.5,care:.5,business:.5,mission:.3,speeding:1,crash:2,fine:.3,clip:.3},
 'Ainult pakid, 40 päevas':{parcel:40},'Ainult tulistab':{shooting:30},'Ainult räpp':{rap:10}}
const poisson=l=>{let n=0,p=Math.exp(-l),s=p,u=Math.random();while(u>s&&n<99){n++;p*=l/n;s+=p}return n}
console.log('mängija'.padEnd(26)+'päev '+sides.map(s=>s[1].padStart(8)).join(''))
for(const [name,t] of Object.entries(types)){let b={};for(let d=1;d<=120;d++){if(d<=60)for(const k in t)for(let i=poisson(t[k]);i-->0;)b=done(b,k,d*DAY+i);if([1,7,30,60,120].includes(d)){const s=scores(b,d*DAY);console.log((d===1?name:'').padEnd(26)+String(d).padStart(4)+' '+keys.map(k=>String(s[k]).padStart(8)).join(''))}}}
