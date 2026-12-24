// B1982: the numbers of draw-list.js.
// Pictures between two layings-out of the list; a moving thing's reach is measured as often.
export const again=32
// The ball a moving thing is looked for with: its limbs swing, and it was measured up to `again` pictures ago.
export const room=far=>far*1.25+1
// Farther than this from the camera and out of the picture, a moving thing's parts are not placed each frame (freeze.js):
// nearer it may still cast a shadow into the picture (the near shadow map reaches 45 m).
export const asleep=distance=>distance>90
// How often the parts of a sleeping one are placed all the same, in pictures.
export const wake=8
