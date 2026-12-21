// B1723: the shared clock the town's traffic runs on moves smoothly whatever each message's delay.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clockSync} from '../public/clock-sync.js'

test('the eased offset moves at most 1% of the frame time once settled, under jittery pings', () => {
  const s=clockSync(),server=5000 // the server runs 5 s ahead of this tab
  let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647
  let last=null,worst=0
  for(let now=0;now<60000;now+=16){
    if(now%2000===0){ // a ping every 2 s, 20..220 ms round trip, uneven each way
      const up=10+rand()*100,down=10+rand()*100,rtt=up+down
      s.pong(rtt,(now-rtt+up+server)+rtt/2-now,now)
    }
    const o=s.offset(now)
    if(now>8000&&last!==null)worst=Math.max(worst,Math.abs(o-last))
    last=o
  }
  assert.ok(worst<=16*.01+1e-9,'offset stepped '+worst+' ms in one frame')
  assert.ok(Math.abs(last-server)<60,'offset '+last+' not near the server time')
})

test('net.now() is the eased clock, not the offset of the latest message', () => {
  const src=readFileSync(new URL('../public/net.js',import.meta.url),'utf8')
  assert.match(src,/now:\(\)=>net\.clock\(\)/)
  assert.doesNotMatch(src,/if\(m\.time\)offset=/)
})
