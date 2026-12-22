// B1624: an earning with its reason. earn(stats, n, why) adds n euros to stats.money; when stats is the game's
// purse-backed stats (purse.js wallet), it goes to the server as one change with `why`, so the server can keep
// the reason, log it and cap each kind of earning on its own (public/earn-rules.js). A plain object (the
// rules' tests, offline) just gets the euros added. Returns the euros added (0 for nothing).
const sinks=new WeakMap()
// B1881: who wants to know of an earning: heard(euros, reason). earned() is also for pay the server put in the purse itself.
const heard=new Set()
export const onEarned=fn=>{heard.add(fn)}
export const earned=(n,why)=>{for(const f of heard)f(n,why)}
export const bindEarn=(stats,fn)=>{sinks.set(stats,fn)}
export function earn(stats,n,why='game'){
  n=Math.round(+n)
  if(!(n>0)||!stats)return 0
  const fn=sinks.get(stats)
  if(fn){fn(n,why);earned(n,why)}else stats.money+=n
  return n
}
