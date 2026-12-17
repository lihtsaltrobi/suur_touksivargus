// B1340: a quick press and release between frames still steers once.
// Other consumers (actions, rooms, touch controls) only see held keys.
const directions=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])
export class DirectionKeys extends Set{
  taps=new Set()
  press(code,ride){
    this.add(code)
    if(!directions.has(code))return
    if(this.ride!==ride){this.endFrame();this.ride=ride}
    this.taps.add(code)
  }
  axis(plus,minus,ride){
    const a=this.has(plus),b=this.has(minus)
    if(a||b||this.ride!==ride)return a-b
    return this.taps.has(plus)-this.taps.has(minus)
  }
  endFrame(){if(this.taps.size)this.taps.clear()}
  clear(){super.clear();this.endFrame()}
}
