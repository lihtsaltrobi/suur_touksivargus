//! The core: what every platform has in common (docs/tuum.md). It knows no graphics library and no script engine; the host
//! writes into its memory, calls these functions and reads the answer from its memory. All numbers are little-endian f32 / u32.
mod field;
#[cfg(not(target_arch = "wasm32"))]
mod node;

use field::Field;

/// Counted up when a function's meaning changes; public/tuum.js refuses a core of another number.
pub const FACE: u32 = 1;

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

/// A field: many things of one kind that stand still, each a ball (x, y, z, radius) for deciding whether it is in the picture.
#[no_mangle]
pub extern "C" fn field_new() -> *mut Field {
    Box::into_raw(Box::default())
}
/// # Safety
/// `f` is a living field.
#[no_mangle]
pub unsafe extern "C" fn field_drop(f: *mut Field) {
    drop(Box::from_raw(f))
}
/// `n` things more, as x, y, z, radius each. Answers the group's number, for taking them away together (a map tile's things).
/// # Safety
/// `f` is a living field, `balls` has 4·n numbers.
#[no_mangle]
pub unsafe extern "C" fn field_add(f: *mut Field, balls: *const f32, n: usize) -> u32 {
    (*f).add(std::slice::from_raw_parts(balls, n * 4))
}
/// # Safety
/// `f` is a living field.
#[no_mangle]
pub unsafe extern "C" fn field_take(f: *mut Field, group: u32) -> u32 {
    (*f).take(group) as u32
}
/// The first place of a group's things: thing `i` of the group is `field_first + i` until the group is taken away.
/// # Safety
/// `f` is a living field.
#[no_mangle]
pub unsafe extern "C" fn field_first(f: *const Field, group: u32) -> u32 {
    (*f).first(group)
}
/// # Safety
/// `f` is a living field.
#[no_mangle]
pub unsafe extern "C" fn field_size(f: *const Field) -> u32 {
    (*f).size() as u32
}
/// Which things are in the picture: their places in rising order into `out` (as much room as `field_size`), answers how many.
/// `planes`: six times a, b, c, d (inside where a·x+b·y+c·z+d ≥ 0, a b c of length 1); `eye` x, y, z, `far` metres.
/// # Safety
/// `f` is a living field, `planes` has 24 numbers, `eye` 3, `out` room for `field_size`.
#[no_mangle]
pub unsafe extern "C" fn field_seen(f: *const Field, planes: *const f32, eye: *const f32, far: f32, out: *mut u32) -> u32 {
    let f = &*f;
    f.seen(&*(planes as *const [[f32; 4]; 6]), &*(eye as *const [f32; 3]), far, std::slice::from_raw_parts_mut(out, f.size())) as u32
}
