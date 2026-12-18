// B1604: a passenger keeps their seat in another player's vehicle across a reconnect. A server restart
// numbers the connections again from 1, in whatever order the browsers come back, so a seat cannot
// name its vehicle by the driver's connection id alone. The driver's tab makes one random ride key
// and sends it while driving; the seat carries that key and finds the driver by it after a reconnect.
// The key is random per tab, not the player's identity, so it tells the others nothing about who it is.

// How long a passenger waits, seated where the vehicle was, for a driver who has dropped off the list.
export const grace=15000
const chars='abcdefghijklmnopqrstuvwxyz0123456789'
export const validKey=k=>typeof k==='string'&&/^[a-z0-9]{8,16}$/.test(k)?k:undefined
export function makeKey(rand=Math.random){
  let k=''
  for(let i=0;i<12;i++)k+=chars[Math.min(35,Math.floor(rand()*36))]
  return k
}
// The driver of a seat among all players (every room), or null. A seat with a key finds the driver
// by key, whatever id they have now. A seat without one (an older driver) trusts the id only while
// the passenger's own connection is the one it boarded on: after a reconnect that id may be anyone.
export function driverOf(seat,players,me,sameLink=true){
  if(!seat)return null
  const key=validKey(seat.key)
  if(!key&&!sameLink)return null
  return players.find(q=>q.id!==me&&(key?q.rideKey===key:q.id===seat.with))||null
}
// What a seated passenger does this frame. found: the driver is on the list; online: the socket is open;
// lost: when the driver went missing with the socket open (0 otherwise). While offline nothing is known,
// so the passenger just waits and the clock has not started; once online the driver has grace ms to show up.
// act: 'ride' (follow the vehicle), 'wait' (stay put in the seat) or 'gone' (get out calmly beside it).
export function keep({found,online,lost=0,now,limit=grace}){
  if(found)return {lost:0,act:'ride'}
  if(!online)return {lost:0,act:'wait'}
  const since=lost||now
  return {lost:since,act:now-since<limit?'wait':'gone'}
}
