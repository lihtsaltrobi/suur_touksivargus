// Getting off or out of the vehicle being driven, wired at startup (B984): rides.js does it and registers it here,
// so wounds, police and weapons can throw the player off without importing rides.js, which imports them.
let off=()=>{}
export const dismount=(crash=false,water=false)=>off(crash,water)
export const onDismount=fn=>{off=fn}
