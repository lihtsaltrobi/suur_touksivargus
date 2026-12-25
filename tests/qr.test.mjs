// B2008: the QR codes of our own (public/qr.js). They were read back with an independent decoder (jsQR, not kept here) for
// every length from 1 to 213 characters, versions 1 to 10; this pins the picture it read, and the parts the standard gives.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {qr,checks,format,versionInfo,paint,quiet} from '../public/qr.js'

const text=m=>m.map(r=>r.map(v=>v?1:0).join('')).join('\n')
test('the check bytes, the format and the version marks are the standard\'s own examples',()=>{
  // ISO/IEC 18004 annex I: "01234567" in version 1-M.
  assert.deepEqual(checks([0x10,0x20,0x0c,0x56,0x61,0x80,0xec,0x11,0xec,0x11,0xec,0x11,0xec,0x11,0xec,0x11],10),[0xa5,0x24,0xd4,0xc1,0xed,0x36,0xc7,0x87,0x2c,0x55])
  assert.equal(format(5).toString(2),'100000011001110');assert.equal(versionInfo(7).toString(2),'111110010010100')
})
test('the pictures that were read back stay as they are',()=>{
  const link='https://example.com/#seo=ABCD2345',m=qr(link)
  assert.equal(m.length,29);assert.ok(m.every(r=>r.length===29))
  const sum=t=>createHash('sha256').update(text(qr(t))).digest('hex').slice(0,16)
  assert.deepEqual([link,'x'.repeat(100),'Tõuks '.repeat(28)].map(sum),['44c9ee0c6da86c73','898a791db8daf879','9cdcc014da1160d2'])
  assert.throws(()=>qr('x'.repeat(214)))
})
test('it is drawn black on white with four light squares round it',()=>{
  const calls=[],q={fillStyle:'',fillRect(...a){calls.push([this.fillStyle,...a])}},c={getContext:()=>q}
  paint(c,'https://example.com/#seo=ABCD2345',300)
  const k=Math.floor(300/37);assert.equal(c.width,37*k);assert.deepEqual(calls[0],['#fff',0,0,37*k,37*k])
  assert.ok(calls.slice(1).every(([f,x,y])=>f==='#000'&&x>=quiet*k&&y>=quiet*k&&x<33*k&&y<33*k))
})
