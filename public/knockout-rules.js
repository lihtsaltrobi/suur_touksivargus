// B1697: what waking up after a knockout costs. Cash below the starting sum pays nothing and gets nothing (B1656
// filled it up to the starting sum, money for dying); from the starting sum up the fee comes off. Shared by the
// server (server/money.mjs respawn) and an offline purse (purse.js).
export const knockoutFee=15,freeBelow=250
export const afterKnockout=(cash,fee=knockoutFee)=>cash<freeBelow?cash:Math.max(0,cash-fee)
// What the toast says: the fee paid, or that it was let off.
export const wakeNote=cash=>{const paid=cash-afterKnockout(cash);return paid>0?'−€'+paid:'kiirabi tasuta'}
