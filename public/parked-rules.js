// B1459, B959: what a standing car is at the moment. 'far': a plain shape in its tile's mesh; 'near': the one with
// wheels and lamps; 'real': a ride that can be taken; 'taken': its place is empty, because the game's shared state
// holds it somewhere (rides.js draws it there). Each step back comes a little later than the step forward.
export const real=[16,22],near=[70,80]
export const swap=(is,away,taken)=>taken?'taken':away<real[+(is==='real')]?'real':away<near[+(is==='near'||is==='real')]?'near':'far'
