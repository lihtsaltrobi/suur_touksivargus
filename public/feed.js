// Rules of the game event feed, kept free of the browser so they can be tested.

// The person model's neck starts at 1.58 m and the hair ends near 1.99 m.
const neck=1.5,crown=2.2
// aimHeight is where the shot passes, measured from the target's feet.
export function headshot(aimHeight){
  return aimHeight>=neck&&aimHeight<crown
}

export const feedLength=5
