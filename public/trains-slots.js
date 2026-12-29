// Written by tools/train-slots.mjs: the commuter timetable of Balti jaam, clear of the Vikerrong trains (B1875).
// Seconds; order: the platform tracks in the order their trains come. held: for each of these, the changes of trains of
// the hour that are left out because a Vikerrong is on the way: the train at the platform stays for the next one's time.
export const cycle=450,dwell=315,phase=10,order=[0,1,4,3,5]
// 0: the even trains of the track are Škodas, 1: the odd ones, so that both kinds stand in the station nearly all the time.
export const first=[1,0,0,1,0]
export const held=[[1,4],[2,6,7],[3,5],[],[1,5,7]]
