// B1095 (M010): a figure on foot leans into its turns, more the faster it goes: a share of the lean a bicycle would
// need (atan of the sideways pull over gravity), less again at a walk, at most about 9 degrees. Pure rules for
// body-lean.js.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const most=.15,share=.35,run=6.5,fastest=12
// turn: the yaw rate in rad/s (positive to the left), speed in m/s. Positive leans left (the figure's rotation.z).
export const lean=(turn,speed)=>speed<.5||speed>fastest?0:clamp(Math.atan(turn*speed/9.81)*share*Math.min(1,speed/run),-most,most)
export const ease=(now,want,dt)=>now+(want-now)*(1-Math.exp(-dt*8))
export const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
