// B2070: the example of a game on the casino's base (docs/casino.md), only for the tests: "kull ja kiri" (heads or tails). coin: one bets on
// 'kull' or 'kiri' for ten seconds, the coin falls, twice the bet for the right side. brave: after the fall each winner in turn may take the money
// ({act:'stop'}) or toss once more ({act:'toss'}), and may double the bet for it. slot: a machine: the coin falls at once.
import {house} from '../../server/casino-house.mjs'
const side=on=>on==='kull'||on==='kiri'?on:null,toss=pick=>pick(2)?'kull':'kiri'
export const coin=house({kind:'rulett',seats:6,bets:10000,show:3000,wager:side,deal:({pick})=>({up:toss(pick)}),pays:(r,b)=>b.on===r.up?b.n*2:0})
export const slot=house({kind:'automaat',seats:1,bets:0,show:3000,wager:side,deal:({pick})=>({up:toss(pick)}),pays:(r,b)=>b.on===r.up?b.n*2:0})
export const brave=house({kind:'blackjack',seats:5,bets:10000,think:8000,show:3000,wager:on=>side(on),
  deal:({bets,pick})=>{const up=toss(pick);return {up,secret:42,go:bets.filter(b=>b.on===up).map(b=>b.key),out:{}}},
  turn:r=>r.go[0]??null,
  act(r,{key,what,pick}){
    if(what==='stop'){r.go.shift();return {r}}
    if(what!=='toss'&&what!=='double')return null
    r.out[key]=toss(pick)===r.up?4:0;r.go.shift();return what==='double'?{r,more:{on:r.up,n:5}}:{r}
  },
  idle(r){r.go.shift();return r},
  pays:(r,b)=>b.on===r.up?b.n*(r.out[b.key]??2):0,
  view:({secret,...r})=>r})
