// B2429: where to and how far, for the small sign in the corner (way-chip.js). Pure.
// The turn (radians, clockwise, 0: straight ahead) from where the camera looks to a place. fx,fz: the way it looks on the ground.
export const bearing=(fx,fz,dx,dz)=>Math.atan2(fx*dz-fz*dx,fx*dx+fz*dz)
// The steps the arrow is drawn in, so that it is written only when it really turned.
export const STEP=3
export const notch=a=>Math.round(a*180/Math.PI/STEP)*STEP
