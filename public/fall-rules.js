// B1009: damage from a hard landing, by the speed the player hits the ground with.
// Gravity in movement.js is 19 m/s², so a drop of h metres lands at sqrt(2*19*h) m/s.
export const GRAVITY=19
export const SAFE=4 // metres: up to here a fall does no harm
export const DEADLY=15 // metres: from here a fall takes all health
// Softer ground lets the player fall further for the same harm.
export const SOFTEN={hard:1,snow:.6,water:0}
export const dropOf=speed=>speed*speed/(2*GRAVITY)
// Health lost (0–100) for a landing at this downward speed (m/s, either sign) on this ground.
export function fallDamage(speed,ground='hard'){
  const h=dropOf(Math.abs(speed)||0)
  if(h<=SAFE)return 0
  const soft=SOFTEN[ground]??1
  return Math.min(100,Math.round((h-SAFE)/(DEADLY-SAFE)*100*soft))
}
// B1725: a landing this soon (ms) after the player was put down at a spawn, a wake-up or a resumed spot is the world
// settling under them (ground or roofs arriving late), not a fall: it does no harm. A jump off a roof takes longer.
export const GRACE=3000
export const settling=since=>since>=0&&since<GRACE
