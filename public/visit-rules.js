// B993: a plugin leaves its room only through the leave() its visit got on entry. Each visit has its own number and
// exit() ends it, so a timer or promise that fires after the player left, maybe into another room, closes nothing.
// leave() waits for the current frame to finish, as the old dynamic import of rooms.js did, and resolves true if it
// closed the room.
export function visits(exit){
  let now=0
  return {
    open(){const id=++now;return ()=>new Promise(done=>queueMicrotask(()=>{const ok=id===now;if(ok)exit();done(ok)}))},
    close(){now++}
  }
}
