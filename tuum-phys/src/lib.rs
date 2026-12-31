//! The game's physics (docs/physics-core.md): one world in which everything that moves pushes everything else. It knows no graphics and no script
//! engine; the host writes numbers into `io`, gives an order and reads `out`. The same source is WebAssembly in the browser and machine code on the Xbox.
#[cfg(not(target_arch = "wasm32"))]
mod node;
pub mod world;
use world::World;

/// Counted up when a function's meaning changes; public/phys.js refuses another number.
pub const FACE: u32 = 1;
#[no_mangle]
pub extern "C" fn phys_face() -> u32 {
    FACE
}
#[no_mangle]
pub extern "C" fn phys_new() -> *mut World {
    Box::into_raw(Box::default())
}
/// # Safety
/// `w` is a living world.
#[no_mangle]
pub unsafe extern "C" fn phys_drop(w: *mut World) {
    drop(Box::from_raw(w))
}
/// Where the numbers of an order go, with room for at least `n` of them.
/// # Safety
/// `w` is a living world.
#[no_mangle]
pub unsafe extern "C" fn phys_io(w: *mut World, n: usize) -> *mut f64 {
    if (*w).io.len() < n {
        (*w).io.resize(n, 0.0);
    }
    (*w).io.as_mut_ptr()
}
/// # Safety
/// `w` is a living world.
#[no_mangle]
pub unsafe extern "C" fn phys_order(w: *mut World, what: u32, n: usize) -> f64 {
    (*w).order(what, n)
}
/// # Safety
/// `w` is a living world.
#[no_mangle]
pub unsafe extern "C" fn phys_step(w: *mut World, n: u32) -> usize {
    (*w).step(n)
}
/// Where the rows begin: 0 those that moved, 1 the blows; how many blows there are is phys_hits.
/// # Safety
/// `w` is a living world.
#[no_mangle]
pub unsafe extern "C" fn phys_out(w: *mut World, which: u32) -> *const f64 {
    if which == 0 { (*w).out.as_ptr() } else { (*w).hits.as_ptr() }
}
/// # Safety
/// `w` is a living world.
#[no_mangle]
pub unsafe extern "C" fn phys_hits(w: *mut World) -> usize {
    (*w).hits.len() / world::HIT
}
