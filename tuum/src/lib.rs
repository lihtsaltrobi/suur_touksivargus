//! The core: what every platform has in common (docs/tuum.md). It knows no graphics library and no script engine; the host
//! writes into its memory, calls these functions and reads the answer from its memory. All numbers are little-endian f32 / u32.
mod cloth;
mod join;
#[cfg(not(target_arch = "wasm32"))]
mod node;
mod scene;

use scene::Scene;

/// Counted up when a function's meaning changes; public/tuum.js refuses a core of another number.
pub const FACE: u32 = 2;

#[no_mangle]
pub extern "C" fn tuum_face() -> u32 {
    FACE
}

/// Room for `words` numbers of four bytes, zeroed. It is given back with `tuum_free` and the same number.
#[no_mangle]
pub extern "C" fn tuum_room(words: usize) -> *mut u32 {
    Box::into_raw(vec![0u32; words].into_boxed_slice()) as *mut u32
}
/// # Safety
/// `at` and `words` are those of one `tuum_room`, given back once.
#[no_mangle]
pub unsafe extern "C" fn tuum_free(at: *mut u32, words: usize) {
    drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(at, words)))
}

/// Room for the places and matrices of `rows` things.
#[no_mangle]
pub extern "C" fn scene_new(rows: usize) -> *mut Scene {
    Box::into_raw(Box::new(Scene::new(rows)))
}
/// # Safety
/// `s` is a living scene.
#[no_mangle]
pub unsafe extern "C" fn scene_drop(s: *mut Scene) {
    drop(Box::from_raw(s))
}
/// Where a row of numbers begins: 0 places (10 f64 a thing), 1 matrices (16 f64), 2 matrices in the world (16 f64), 3 flags (u8), 4 state (u8),
/// 5 parents (i32), 6 what the matrices were made of (10 f64).
/// # Safety
/// `s` is a living scene.
#[no_mangle]
pub unsafe extern "C" fn scene_at(s: *mut Scene, which: u32) -> *mut u8 {
    let s = &mut *s;
    match which {
        0 => s.place.as_mut_ptr().cast(),
        1 => s.local.as_mut_ptr().cast(),
        2 => s.world.as_mut_ptr().cast(),
        3 => s.flags.as_mut_ptr(),
        4 => s.state.as_mut_ptr(),
        5 => s.parent.as_mut_ptr().cast(),
        _ => s.made.as_mut_ptr().cast(),
    }
}
/// # Safety
/// `s` is a living scene of at least `rows`.
#[no_mangle]
pub unsafe extern "C" fn scene_lay(s: *mut Scene, rows: usize) {
    (*s).lay(rows)
}
/// Answers how many things have another place in the world now.
/// # Safety
/// `s` is a living scene.
#[no_mangle]
pub unsafe extern "C" fn scene_walk(s: *mut Scene) -> u32 {
    (*s).walk() as u32
}

/// Cloth in the wind (cloth.rs, public/cloth-flags.js). Not every core has it: a page asks whether the function is there.
#[no_mangle]
pub extern "C" fn cloth_new() -> *mut cloth::Loom {
    Box::into_raw(Box::default())
}
/// # Safety
/// `l` is a living loom.
#[no_mangle]
pub unsafe extern "C" fn cloth_drop(l: *mut cloth::Loom) {
    drop(Box::from_raw(l))
}
/// Where the numbers of an order go, with room for at least `n` f32 of them.
/// # Safety
/// `l` is a living loom.
#[no_mangle]
pub unsafe extern "C" fn cloth_io(l: *mut cloth::Loom, n: usize) -> *mut f32 {
    if (*l).io.len() < n {
        (*l).io.resize(n, 0.0);
    }
    (*l).io.as_mut_ptr()
}
/// # Safety
/// `l` is a living loom.
#[no_mangle]
pub unsafe extern "C" fn cloth_order(l: *mut cloth::Loom, what: u32, n: usize) -> f64 {
    (*l).order(what, n)
}
/// A picture of `dt` seconds for `rows` cloths; answers for how many points `cloth_out` has room: their places, then their normals.
/// # Safety
/// `l` is a living loom.
#[no_mangle]
pub unsafe extern "C" fn cloth_run(l: *mut cloth::Loom, rows: usize, points: usize, dt: f64) -> usize {
    (*l).run(rows, points, dt as f32)
}
/// # Safety
/// `l` is a living loom.
#[no_mangle]
pub unsafe extern "C" fn cloth_out(l: *mut cloth::Loom) -> *const f32 {
    (*l).out.as_ptr()
}

/// The shapes the things of a tile are of, and the jobs that join those things into a few meshes (join.rs, public/tuum-join.js).
#[no_mangle]
pub extern "C" fn join_new() -> *mut join::Shapes {
    Box::into_raw(Box::default())
}
/// # Safety
/// `l` is a living list of shapes. Jobs that still run keep the shapes they need.
#[no_mangle]
pub unsafe extern "C" fn join_drop(l: *mut join::Shapes) {
    drop(Box::from_raw(l))
}
/// One shape more; answers its number, or u32::MAX when its numbers do not fit together.
/// # Safety
/// `l` is a living list of shapes, `at` has the head and the body that join.rs `Shapes::add` tells of, `words` numbers in all.
#[no_mangle]
pub unsafe extern "C" fn join_shape(l: *mut join::Shapes, at: *const u32, words: usize) -> u32 {
    (*l).add(&*(at as *const [u32; 8]), std::slice::from_raw_parts(at.add(8), words - 8))
}
/// A job with room for so many f64 of rows, u32 of marks and f64 more. kind 0: a tile's things, 1: the parts of its walls.
#[no_mangle]
pub extern "C" fn join_job(kind: u32, rows: usize, marks: usize, more: usize) -> *mut join::Job {
    Box::into_raw(Box::new(join::Job::new(kind, rows, marks, more)))
}
/// Where a list of numbers begins. To be written before join_go: 0 rows, 1 marks, 2 more. To be read once it is done: 3 meshes (u32),
/// 4 bounds (f64), 5 order (u32), 6 stretches (u32), 7 data (u32, f32, i8 and u16).
/// # Safety
/// `j` is a living job.
#[no_mangle]
pub unsafe extern "C" fn join_at(j: *mut join::Job, which: u32) -> *mut u8 {
    let j = &mut *j;
    match which {
        0 => j.input.rows.as_mut_ptr().cast(),
        1 => j.input.marks.as_mut_ptr().cast(),
        2 => j.input.more.as_mut_ptr().cast(),
        3 => j.output.meshes.as_mut_ptr().cast(),
        4 => j.output.bounds.as_mut_ptr().cast(),
        5 => j.output.order.as_mut_ptr().cast(),
        6 => j.output.stretches.as_mut_ptr().cast(),
        _ => j.output.data.as_mut_ptr().cast(),
    }
}
/// How many numbers it has.
/// # Safety
/// `j` is a living job.
#[no_mangle]
pub unsafe extern "C" fn join_size(j: *const join::Job, which: u32) -> u32 {
    let (i, o) = (&(*j).input, &(*j).output);
    (match which {
        0 => i.rows.len(),
        1 => i.marks.len(),
        2 => i.more.len(),
        3 => o.meshes.len(),
        4 => o.bounds.len(),
        5 => o.order.len(),
        6 => o.stretches.len(),
        _ => o.data.len(),
    }) as u32
}
/// Does the job. apart 1: on a thread of its own, where there are threads (not in WebAssembly). What was written into it is gone then.
/// # Safety
/// `l` is a living list of shapes, `j` a living job that has not gone yet.
#[no_mangle]
pub unsafe extern "C" fn join_go(l: *const join::Shapes, j: *mut join::Job, apart: u32) {
    (*j).go(&*l, apart != 0)
}
/// 0 not yet, 1 done, 2 its numbers do not fit together: the host does it itself.
/// # Safety
/// `j` is a living job.
#[no_mangle]
pub unsafe extern "C" fn join_ready(j: *mut join::Job) -> u32 {
    (*j).ready()
}
/// Gives the job back; one that still runs is waited for.
/// # Safety
/// `j` is a living job.
#[no_mangle]
pub unsafe extern "C" fn join_free(j: *mut join::Job) {
    let mut j = Box::from_raw(j);
    j.wait()
}
