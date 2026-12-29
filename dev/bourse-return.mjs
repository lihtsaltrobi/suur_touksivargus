// B2037: every open order of the Börs cancelled and its money back where it came from. B2038: and what was put aside for a new firm's shares, the
// bonds at what they cost and the fund's units at their price. For going back for good to a release from before, which knows nothing of them.
// Stop the server first:  node dev/bourse-return.mjs <database file>
import {existsSync} from 'node:fs'
import {moneyStore} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'

const file=process.argv[2]
if(!file||!existsSync(file)){console.error('usage: node dev/bourse-return.mjs <database file>');process.exit(1)}
const money=moneyStore(file),store=investStore(money),done=store.orders.returnAll(Date.now()),more=store.more.returnAll(Date.now())
console.log(done.length+' orders cancelled, €'+done.reduce((n,o)=>n+o.held,0)+' given back; '+more.length+' of the fund, bonds and new firms, €'+more.reduce((n,v)=>n+v,0))
money.close()
