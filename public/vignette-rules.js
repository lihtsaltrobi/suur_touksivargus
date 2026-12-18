// B1313: a gentle vignette over the view (the #vignette layer between the canvas and the HUD). Pure: how dark its
// corners get, as the alpha of black at the very corner; the middle of the view is never touched.
const clamp=x=>Math.max(0,Math.min(1,x))
// By day barely there, at night a little more (the eye looks into the light in the middle), and a touch more again
// at speed in a vehicle. day is the daylight of clock.js (0 night, 1 day); a room counts as day.
export function strength({day=1,speed=0,ride=false}={}){
  const dark=.16+.12*(1-clamp(Number.isFinite(day)?day:1))
  const rush=ride?.06*clamp((Math.abs(speed||0)-10)/20):0
  return +(dark+rush).toFixed(3)
}
export const most=strength({day:0,speed:99,ride:true})
