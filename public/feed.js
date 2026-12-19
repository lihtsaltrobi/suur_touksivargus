// Rules of the game event feed, kept free of the browser so they can be tested.

// The person model stands 1.8 m tall: the neck starts at 1.42 m and the hair ends near 1.79 m.
export const neck=1.35,crown=2 // B1626: the server's shot check (server/shot-check.mjs) reads them too
// aimHeight is where the shot passes, measured from the target's feet.
export function headshot(aimHeight){
  return aimHeight>=neck&&aimHeight<crown
}

export const feedLength=5
