// B1144 (M073), B1145 (M074): the driving aids as a setting: ABS (the foot brake never locks the wheels), traction
// control (the driven wheels stay just below wheelspin) and stability control (the yaw rate is pulled towards what
// the wheel asks for). 'normal' is the car as it always drove; 'off' lets the front wheels lock under a hard brake,
// the driven wheels spin and the slides go on; 'strong' holds the car firmly. Pure rules for motion.js.
export const levels=['off','normal','strong']
export const labels={off:'Väljas',normal:'Tavaline',strong:'Tugev'}
export const known=l=>levels.includes(l)?l:'normal'
// firm (B2133): the share left out of what the tyres would turn the nose beyond where the car can follow (motion.js).
// spinning: the sports car in a forward gear, which may spin its rear wheels a little under the usual aids.
export function aids(level,spinning,sport){
  if(level==='off')return {tc:1.5,yaw:0,catch:.5,stab:8,firm:0,brake:1.25,lock:true,abs:false}
  if(level==='strong')return {tc:.85,yaw:sport?4:7,catch:1.3,stab:40,firm:1,brake:1,lock:false,abs:true}
  return {tc:spinning?1.12:.95,yaw:sport?2:4,catch:1,stab:25,firm:sport?.9:.95,brake:1,lock:false,abs:false}
}
