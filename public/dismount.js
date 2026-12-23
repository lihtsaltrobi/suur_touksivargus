// Getting off or out of the vehicle being driven, wired at startup (B984): rides.js does it and registers it here,
// so wounds, police and weapons can throw the player off without importing rides.js, which imports them.
let off=()=>{}
export const dismount=(crash=false,water=false)=>off(crash,water)
export const onDismount=fn=>{off=fn}
// B1809: the player's own wish to get out (E, the action list). From a moving car that is a jump (rollaway.js); a
// dismount() above, by the police, a knockout or the tax collector, still sets the car down where it is.
let jump=()=>false
export const getOut=()=>jump()||off()
export const onGetOut=fn=>{jump=fn}
