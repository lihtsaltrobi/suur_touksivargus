// B1106 (M022), B1092 (M007): a forgiving jump. Pure rules for movement.js.
// Coyote time: just after walking off an edge (not after a jump, which rises) Space still jumps.
// Buffer: Space pressed in the air shortly before landing jumps on landing, as if pressed then.
export const coyote=.12,buffer=.15,lift=7.6
export const canJump=(grounded,air,vy)=>grounded||air<coyote&&vy<=0
export const buffered=(asked,now)=>asked!=null&&now-asked>=0&&now-asked<buffer
