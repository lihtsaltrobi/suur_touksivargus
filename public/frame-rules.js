// B1052: smoothing and decay that come out the same at any frame rate. A per-frame lerp(a,b,f), x*=f or
// a+=step closes more of the gap at 144 Hz than at 30 Hz, and lerp(a,b,min(1,dt*k)) is only right for small
// steps (Freya Holmér, "Lerp smoothing is broken"; Glenn Fiedler, "Fix Your Timestep!"). These take the frame's
// dt and are exact for any of it; each old per-frame number is kept as it was at 60 Hz, so the feel there stays.
export const hz=60
// The share of the gap closed in dt seconds at rate (1/s): a=lerp(a,b,toward(rate,dt)).
export const toward=(rate,dt)=>dt>0?1-Math.exp(-rate*dt):0
// The rate whose 60 Hz frame closes the share f that an old per-frame lerp(a,b,f) did.
export const rateOf=f=>-hz*Math.log(1-Math.min(f,.999999))
// The rate that matches an old lerp(a,b,Math.min(1,dt*k)) at 60 Hz.
export const linearRate=k=>rateOf(k/hz)
// What is left after dt seconds of an old per-frame x*=keep.
export const keepFor=(keep,dt)=>dt>0?keep**(dt*hz):1
