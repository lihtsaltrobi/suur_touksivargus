// B2140: prints what a game controller cannot do yet (dev/pad-keys-rules.mjs): keys of the code without a button, a button
// twice, lines that name a key of the keyboard while a controller is in use. Ends with 1 when anything is left.
//   node dev/pad-keys.mjs [--states] (also the buttons of every situation)
import {report,reach,street} from './pad-keys-rules.mjs'
const r=report()
if(process.argv.includes('--states'))for(const s of street)console.log(s.padEnd(6),[...reach(s)].map(([c,h])=>c.replace(/^(Key|Digit)/,'')+'='+h).join(' · '))
console.log(`${r.files} files, ${r.codes} keys, ${r.lines} lines that name a key`)
console.log(`\nMISSING ${r.missing.length}`);for(const m of r.missing)console.log(' ',m.code.padEnd(12),m.state.slice(0,60).padEnd(18),m.file.padEnd(28),m.why)
console.log(`\nDOUBLE ${r.doubles.length}`);for(const d of r.doubles)console.log(' ',d.state,d.code,d.buttons.join(' + '))
console.log(`\nHINTS ${r.hints.length}`);for(const h of r.hints)console.log(' ',(h.file+':'+h.line).padEnd(32),'['+h.left+']',h.now.replace(/\s+/g,' ').slice(0,130))
process.exit(r.missing.length+r.doubles.length+r.hints.length?1:0)
