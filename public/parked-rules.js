// B1459: what a standing car is at the moment. 'still': a light shape in its bay; 'real': a ride that can be taken;
// 'taken': its place is empty, because the game's shared state holds it somewhere (rides.js draws it there).
export const close=20,far=27
export const swap=(is,away,taken)=>taken?'taken':away<close||is==='real'&&away<far?'real':'still'
