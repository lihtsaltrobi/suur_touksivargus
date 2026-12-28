// B2037: every open order of the Börs cancelled and its money back where it came from. For going back for good to a release from before
// B2037, which knows nothing of orders. Stop the server first:  node dev/bourse-return.mjs <database file>
import {existsSync} from 'node:fs'
import {moneyStore} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'

const file=process.argv[2]
if(!file||!existsSync(file)){console.error('usage: node dev/bourse-return.mjs <database file>');process.exit(1)}
const money=moneyStore(file),done=investStore(money).orders.returnAll(Date.now())
console.log(done.length+' orders cancelled, €'+done.reduce((n,o)=>n+o.held,0)+' given back')
money.close()
