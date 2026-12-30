//! The core: what every platform has in common (docs/tuum.md). It knows no graphics library and no script engine; the host
//! writes into its memory, calls these functions and reads the answer from its memory. All numbers are little-endian f32 / u32.
mod field;
mod join;
#[cfg(not(target_arch = "wasm32"))]
mod node;
mod scene;

use field::Field;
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

mod orders;
mod pages;
use orders::Orders;
use pages::Pages;

/// Records of what is drawn, and the orders made of them (orders.rs).
#[no_mangle]
pub extern "C" fn orders_new() -> *mut Orders {
    Box::into_raw(Box::default())
}
/// # Safety
/// `o` is a living store.
#[no_mangle]
pub unsafe extern "C" fn orders_drop(o: *mut Orders) {
    drop(Box::from_raw(o))
}
/// Keeps a record of `orders::WORDS` words; answers its number, u32::MAX when it is not a right one.
/// # Safety
/// `o` is a living store, `record` has as many words.
#[no_mangle]
pub unsafe extern "C" fn orders_add(o: *mut Orders, record: *const i32) -> u32 {
    (*o).add(&*(record as *const [i32; orders::WORDS]))
}
/// # Safety
/// As `orders_add`.
#[no_mangle]
pub unsafe extern "C" fn orders_change(o: *mut Orders, number: u32, record: *const i32) -> u32 {
    (*o).change(number, &*(record as *const [i32; orders::WORDS])) as u32
}
/// Only how much of it is drawn.
/// # Safety
/// `o` is a living store.
#[no_mangle]
pub unsafe extern "C" fn orders_draws(o: *mut Orders, number: u32, count: u32, instances: u32, first: u32) -> u32 {
    (*o).draws(number, count as i32, instances as i32, first as i32) as u32
}
/// # Safety
/// `o` is a living store.
#[no_mangle]
pub unsafe extern "C" fn orders_take(o: *mut Orders, number: u32) -> u32 {
    (*o).take(number) as u32
}
/// What is in the picture of the passes in `mask`; answers how many: their numbers are at `orders_at` 2, a byte for each to strike it out at 3.
/// `planes`: six times a, b, c, d in f64 (inside where a·x+b·y+c·z+d ≥ 0), at any address; `room` is added to every radius, what is smaller
/// than `least` is left out. Without a scene (null) only what has no row.
/// # Safety
/// `o` is a living store, `s` a living scene or null, `planes` has 24 numbers.
#[no_mangle]
pub unsafe extern "C" fn orders_choose(o: *mut Orders, s: *const Scene, planes: *const u8, mask: u32, room: f64, least: f32) -> u32 {
    (*o).choose(s.as_ref(), &(planes as *const [[f64; 4]; 6]).read_unaligned(), mask, room, least) as u32
}
unsafe fn listed<'a>(list: *const u32, n: usize) -> Option<&'a [u32]> {
    (!list.is_null()).then(|| std::slice::from_raw_parts(list, n))
}
/// Puts the `n` records of `list` (null: those chosen last and not struck out) in the order they are drawn in; answers how many are drawn. `how`: 1 by pipeline and material, 2 only what is
/// solid, 4 only what is seen through. `view`: the projection times the camera's matrix (16 f64 by columns, at any address), null: all are equally far.
/// # Safety
/// `o` is a living store, `s` a living scene or null, `list` has `n` numbers.
#[no_mangle]
pub unsafe extern "C" fn orders_sort(o: *mut Orders, s: *const Scene, list: *const u32, n: usize, how: u32, view: *const u8) -> u32 {
    let view = if view.is_null() { None } else { Some((view as *const [f64; 16]).read_unaligned()) };
    (*o).sort(s.as_ref(), listed(list, n), how, view.as_ref()) as u32
}
/// The orders for `n` of the sorted ones from the `from`-th on, for the pass the host knows as `pass`; answers how many words.
/// # Safety
/// `o` is a living store.
#[no_mangle]
pub unsafe extern "C" fn orders_write(o: *mut Orders, pass: u32, from: usize, n: usize) -> u32 {
    (*o).write(pass as i32, from, n) as u32
}
/// Where the words written last (0), the numbers sorted last (1), those chosen last (2) and the bytes to strike them out by (3) begin: good until
/// the next writing, sorting or choosing.
/// # Safety
/// `o` is a living store.
#[no_mangle]
pub unsafe extern "C" fn orders_at(o: *const Orders, which: u32) -> *const u32 {
    let o = &*o;
    match which {
        0 => o.words.as_ptr().cast(),
        1 => o.sorted.as_ptr(),
        2 => o.chosen.as_ptr(),
        _ => o.skip.as_ptr().cast(),
    }
}
/// The matrices of the `n` records of `list` (null: of those sorted last) into their slots; answers how many had something new.
/// # Safety
/// `o`, `s` and `p` are living ones, `list` has `n` numbers.
#[no_mangle]
pub unsafe extern "C" fn orders_place(o: *const Orders, s: *const Scene, p: *mut Pages, list: *const u32, n: usize) -> u32 {
    (*o).place(&*s, &mut *p, listed(list, n)) as u32
}

/// The large buffers for the numbers of what is drawn (pages.rs), of 256 KB each. `step`: bytes, where the card lets a bind group begin.
#[no_mangle]
pub extern "C" fn pages_new(step: usize) -> *mut Pages {
    Box::into_raw(Box::new(Pages::new(step)))
}
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_drop(p: *mut Pages) {
    drop(Box::from_raw(p))
}
/// Room of so many bytes among others of its kind; answers the slot's number, u32::MAX when it is too large for a page.
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_take(p: *mut Pages, bytes: usize, kind: u32) -> u32 {
    (*p).take(bytes, kind)
}
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_give(p: *mut Pages, slot: u32) -> u32 {
    (*p).give(slot) as u32
}
/// Of a slot: 0 its page, 1 the byte of the page it begins at, 2 its bytes. u32::MAX: there is no such slot.
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_slot(p: *const Pages, slot: u32, which: u32) -> u32 {
    (*p).slot(slot).map_or(pages::NONE, |s| match which {
        0 => s.page,
        1 => s.at as u32 * 4,
        _ => s.size as u32 * 4,
    })
}
/// `n` numbers into a slot from its `at`-th number on; 1 when anything was new.
/// # Safety
/// `p` is a living one, `from` has `n` numbers.
#[no_mangle]
pub unsafe extern "C" fn pages_put(p: *mut Pages, slot: u32, at: usize, from: *const f32, n: usize) -> u32 {
    (*p).put(slot, at, std::slice::from_raw_parts(from, n)) as u32
}
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_touch(p: *mut Pages, slot: u32) {
    (*p).touch(slot)
}
/// What has to be sent before the next commands: answers how many ranges, three words each at `pages_ranges`: page, first byte, bytes.
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_flush(p: *mut Pages) -> u32 {
    (*p).flush() as u32
}
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_ranges(p: *const Pages) -> *const u32 {
    let p = &*p;
    p.ranges.as_ptr().cast()
}
/// Where a page's bytes begin; they stay there.
/// # Safety
/// `p` is a living one.
#[no_mangle]
pub unsafe extern "C" fn pages_base(p: *mut Pages, page: u32) -> *mut f32 {
    (*p).base(page)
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
