// B2038: the Börs's fund, bonds, new firms, shareholders' meetings and the investors' board (server/invest-more.mjs keeps them, bourse-more.js
// shows them). Every rate, limit and fee of theirs stands in this one table, so the balance of the game's incomes can be set here.
// What chance decides (who pays, how many want a new firm's shares, where its price opens, what a meeting's result does) is drawn by the
// server at the moment it happens; what stands here are only the odds, which the page tells before anybody pays.
import {firmOf} from './firms.js'
import {trade} from './invest-rules.js'
const hour=3600e3,day=24*hour
export const rates={
  // One unit follows the average of all the firms' prices (without what the players' own trades push them by). yield: what the firms'
  // dividends add a day, fee: what the keeper takes a day; both are in the unit's price. A trade costs what shares cost (trade()).
  fund:{most:1000,start:1000,yield:.001,fee:.0002},
  // unit: euros of one bond, most: bonds one player may hold in all, back: the part that comes back when the firm cannot pay.
  // days: the term after the sale has closed, open: days on sale, rate: the interest for the whole term, odds: once in so many it is not paid.
  bond:{unit:100,most:50,back:.3,hit:.06,kinds:{
    kindel:{name:'Rahulik',temper:'rahulik',days:3,open:1,rate:.01,odds:500},
    keskmine:{name:'Keskmine',temper:'keskmine',days:7,open:2,rate:.035,odds:60},
    julge:{name:'Julge',temper:'heitlik',days:14,open:4,rate:.11,odds:15}}},
  // fee: of the shares one gets, at least `least` cents. others: what the rest of the town asks for, of the issue. first: the largest
  // move of the first price, as likely up as down. gap: days from one new firm to the next.
  ipo:{open:2*day,gap:[8,14],fee:.01,least:100,others:[.6,3],first:.25},
  // least: the part of a firm's limit one must hold to vote. dividend: paid at once and taken off the price. grow: the usual size of the move
  // when the firm grows, as likely up as down. others: the other owners' votes, of one person's limit.
  meeting:{open:2*day,gap:[4,7],least:.1,dividend:.02,grow:.05,most:.12,others:[.3,1]},
  // The board: profit in the game's quarter by the most that was invested, counted as at least `least` cents.
  board:{top:10,least:50000}
}
export const fundId='TURUFOND',fundName='Tõuksi Turufond'
export const choices={dividend:'Dividend',grow:'Laienemine'}
// What n shares of a new firm cost with the fee: {value, fee} in cents, cost in whole euros, rounded up.
export function askCost(cents,n){
  if(!(n>0))return {value:0,fee:0,cost:0}
  const value=cents*n,f=Math.max(rates.ipo.least*100,value*rates.ipo.fee*100) // the fee in 1/100 cents
  return {value,fee:f/100,cost:Math.ceil(Math.round(value*100+f)/10000)}
}
export function most(costOf,euros,room){ // the largest n within room whose cost fits
  let lo=0,hi=Math.max(0,room)
  while(lo<hi){const m=Math.ceil((lo+hi)/2);if(costOf(m)<=euros)lo=m;else hi=m-1}
  return lo
}
export const fundFor=(cents,euros,room)=>most(n=>trade(cents,n).cost,euros,room)
// A bond series b {rate, back}: what n bonds bring when the firm pays (interest in whole euros, rounded down) and when it cannot.
export const interest=(b,n)=>Math.floor(Math.round(n*rates.bond.unit*b.rate*100)/100)
export const bondPay=(b,n)=>n*rates.bond.unit+interest(b,n)
export const bondLeft=(b,n)=>Math.floor(Math.round(n*rates.bond.unit*b.back*100)/100)
// How many of n asked shares one gets when all together ask for `asked` of `supply`: the same part for everybody, whole shares, so
// asking with several accounts brings nothing more.
export const portion=(n,supply,asked)=>asked<=supply?n:Math.floor(n*supply/asked)
export const voteLeast=id=>Math.ceil(firmOf(id).most*rates.meeting.least)
export const validKey=k=>typeof k==='string'&&/^[\w-]{8,24}$/.test(k)
