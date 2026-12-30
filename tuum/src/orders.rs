//! The orders for the graphics card. A thing is drawn the first time by three.js; what that took (its pipeline, its groups, its corners, how many)
//! is kept here as a record, and from then on the core chooses what is in the picture, puts it in its order and writes the orders itself.
//! A pass: choose; the host looks at each chosen one and strikes out what is not to be drawn (skip); sort; place, for the matrices; write.
//! The card's own objects stay with the host: here they are numbers it has given them, 0 for none.
//!
//! The orders are 32-bit words, the very ones the Xbox app's page writes for its drawing thread (gpu.mjs there); browsers play them with
//! public/tuum-orders.js. Each is its number, the pass, and what follows here:
//!   1 pipeline     pipeline
//!   2 group        index, group
//!   3 group        index, group, how many offsets, the offsets
//!   4 corners      slot, buffer, offset, size (-1: to its end)
//!   5 index        buffer, 1 for uint32 and 0 for uint16, offset, size (-1: to its end)
//!   6 draw         corners, instances, first corner, first instance
//!   7 drawIndexed  indices, instances, first index, base vertex, first instance
use crate::pages::Pages;
use crate::scene::{Scene, HERE};
use std::cmp::Ordering;

pub const GROUPS: usize = 4;
pub const OFFSETS: usize = 4;
pub const CORNERS: usize = 8;
/// A record as the host writes it, WORDS words, by where each part begins. Whole numbers are i32 / u32, the two orders and the radius
/// f32, the middle three f64 (low word first).
pub const PIPELINE: usize = 0;
pub const GROUP: usize = 1; // by index: 4 groups
pub const MANY: usize = 5; // how many offsets each of them has
pub const OFFSET: usize = 9; // 4 for each
pub const CORNER: usize = 25; // by slot: 8 times buffer, offset, size
pub const INDEX: usize = 49; // buffer, wide, offset, size
pub const COUNT: usize = 53;
pub const INSTANCES: usize = 54;
pub const FIRST: usize = 55;
pub const BASE: usize = 56;
pub const FIRST_INSTANCE: usize = 57;
pub const FLAGS: usize = 58;
pub const MATERIAL: usize = 59;
pub const ID: usize = 60; // the thing's number in three.js, which settles what is equally far
pub const GROUP_ORDER: usize = 61;
pub const RENDER_ORDER: usize = 62;
pub const ROW: usize = 63; // in the scene; -1: it has none, since it stands (tuum-scene.js)
pub const MIDDLE: usize = 64; // the middle of its ball, by which it is seen and near or far: in its own measures, without a row in the world's
pub const SLOT: usize = 70; // where its matrix goes (pages.rs), -1: the host writes it
pub const MATRIX: usize = 71; // which number of the slot it begins at
pub const TURN: usize = 72; // the same for the matrix of its normals, -1: it has none
pub const RADIUS: usize = 73; // of its ball, in the same measures; infinite: always in the picture
pub const PASSES: usize = 74; // a bit for each pass it is drawn in: 1 the picture, 2 the sun's near map, 4 its far ones, the rest are free
pub const WORDS: usize = 75;
/// In FLAGS. CLEAR: it is seen through. KEEPS: what it looks like depends on what was drawn before it (it asks no depth), so it is not
/// moved among others for the sake of its pipeline.
pub const CLEAR: i32 = 1;
pub const KEEPS: i32 = 2;
/// The rest of FLAGS from this bit on: which of its draws it is, for a thing that has several in one pass (its far side before its near one,
/// its materials one after another).
pub const PART: i32 = 8;
/// How a pass is sorted. KIND: what is solid by pipeline and material first and only then by how far; without it as three.js does.
/// ONLY_SOLID, ONLY_CLEAR: for a host that has something of its own to do between the two.
pub const KIND: u32 = 1;
pub const ONLY_SOLID: u32 = 2;
pub const ONLY_CLEAR: u32 = 4;
const NONE: u32 = u32::MAX;

type Record = [i32; WORDS];

#[derive(Clone, Copy)]
struct Key {
    clear: bool,
    keeps: bool,
    group: f32,
    order: f32,
    pipeline: i32,
    material: i32,
    deep: f64,
    id: u32,
    part: i32,
    place: u32,
    number: u32,
}
/// The balls of what stands (no row), eight together, so that all eight are asked about a plane at once. An empty seat is in no pass.
#[derive(Clone, Copy, Default)]
struct Eight {
    x: [f64; 8],
    y: [f64; 8],
    z: [f64; 8],
    r: [f64; 8],
    passes: [u32; 8],
    number: [u32; 8],
}
/// What the pass knows already. No thing has the number 0, so nothing is set at first.
#[derive(Default)]
struct Set {
    pipeline: i32,
    groups: [[i32; 2 + OFFSETS]; GROUPS],
    corners: [[i32; 3]; CORNERS],
    index: [i32; 4],
}
#[derive(Default)]
pub struct Orders {
    records: Vec<Option<Box<Record>>>,
    /// Of each record its place among those that stand or among those that move.
    seats: Vec<u32>,
    free: Vec<u32>,
    stand: Vec<Eight>,
    standing: usize,
    /// The records with a row.
    move_: Vec<u32>,
    /// What choose() found, and for each a byte the host sets when it is not to be drawn after all.
    pub chosen: Vec<u32>,
    pub skip: Vec<u8>,
    keys: Vec<Key>,
    /// The numbers of the pass sorted last, and the words written last.
    pub sorted: Vec<u32>,
    pub words: Vec<i32>,
}

fn right(r: &Record) -> bool {
    r[PIPELINE] != 0 && r[MANY..MANY + GROUPS].iter().all(|n| (0..=OFFSETS as i32).contains(n))
}
// One that is no number (NaN) would leave the order undefined.
fn sure(v: f64) -> f64 {
    if v.is_nan() {
        0.0
    } else {
        v
    }
}
fn word(v: i32) -> f32 {
    sure(f32::from_bits(v as u32) as f64) as f32
}
fn middle(r: &Record) -> [f64; 3] {
    std::array::from_fn(|i| f64::from_bits(r[MIDDLE + i * 2] as u32 as u64 | (r[MIDDLE + i * 2 + 1] as u32 as u64) << 32))
}
// Where a point of a thing's is in the world, as three.js and draw-list.js count it, operation by operation.
fn put(m: &[f64; 16], c: [f64; 3]) -> [f64; 3] {
    std::array::from_fn(|i| m[i] * c[0] + m[4 + i] * c[1] + m[8 + i] * c[2] + m[12 + i])
}
/// view: the projection times the camera's, by columns.
fn deep(view: &[f64; 16], m: Option<&[f64; 16]>, c: [f64; 3]) -> f64 {
    let [x, y, z] = m.map_or(c, |m| put(m, c));
    view[2] * x + view[6] * y + view[10] * z + view[14]
}
fn near<T: PartialOrd>(a: T, b: T) -> Ordering {
    a.partial_cmp(&b).unwrap_or(Ordering::Equal)
}
fn compare(a: &Key, b: &Key, kind: bool) -> Ordering {
    let first = a.clear.cmp(&b.clear).then(near(a.group, b.group)).then(near(a.order, b.order));
    let then = if a.clear {
        near(b.deep, a.deep)
    } else if !kind {
        near(a.deep, b.deep)
    } else if a.keeps || b.keeps {
        a.keeps.cmp(&b.keeps).then(near(a.deep, b.deep))
    } else {
        a.pipeline.cmp(&b.pipeline).then(a.material.cmp(&b.material)).then(near(a.deep, b.deep))
    };
    first.then(then).then(a.id.cmp(&b.id)).then(a.part.cmp(&b.part)).then(a.place.cmp(&b.place))
}
/// three.js's Matrix3.getNormalMatrix, operation by operation: the turn of a matrix, inverted and laid over.
#[rustfmt::skip]
fn normals(m: &[f64; 16]) -> [f64; 9] {
    let [a, b, c, d, e, f, g, h, i] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];
    let (x, y, z) = (i * e - f * h, f * g - i * d, h * d - e * g);
    let whole = a * x + b * y + c * z;
    if whole == 0.0 {
        return [0.0; 9];
    }
    let k = 1.0 / whole;
    [
        x * k, y * k, z * k,
        (c * h - i * b) * k, (i * a - c * g) * k, (b * g - h * a) * k,
        (f * b - c * e) * k, (c * d - f * a) * k, (e * a - b * d) * k,
    ]
}

impl Orders {
    /// The number of a new record; NONE when it is not a right one.
    pub fn add(&mut self, r: &Record) -> u32 {
        if !right(r) {
            return NONE;
        }
        let n = self.free.pop().unwrap_or_else(|| {
            self.records.push(None);
            self.seats.push(0);
            self.records.len() as u32 - 1
        });
        self.records[n as usize] = Some(Box::new(*r));
        self.sit(n, r);
        n
    }
    fn sit(&mut self, n: u32, r: &Record) {
        if r[ROW] >= 0 {
            self.seats[n as usize] = self.move_.len() as u32;
            self.move_.push(n);
            return;
        }
        if self.standing == self.stand.len() * 8 {
            self.stand.push(Eight::default());
        }
        self.seats[n as usize] = self.standing as u32;
        self.standing += 1;
        self.ball(n, r);
    }
    fn ball(&mut self, n: u32, r: &Record) {
        let at = self.seats[n as usize] as usize;
        let (e, i) = (&mut self.stand[at / 8], at % 8);
        [e.x[i], e.y[i], e.z[i]] = middle(r);
        (e.r[i], e.passes[i], e.number[i]) = (f32::from_bits(r[RADIUS] as u32) as f64, r[PASSES] as u32, n);
    }
    // The last one takes its seat.
    fn rise(&mut self, n: u32, moves: bool) {
        let at = self.seats[n as usize] as usize;
        if moves {
            self.move_.swap_remove(at);
            if let Some(&other) = self.move_.get(at) {
                self.seats[other as usize] = at as u32;
            }
            return;
        }
        self.standing -= 1;
        let last = self.standing;
        let from = self.stand[last / 8];
        let (e, i, k) = (&mut self.stand[at / 8], at % 8, last % 8);
        (e.x[i], e.y[i], e.z[i], e.r[i], e.passes[i], e.number[i]) = (from.x[k], from.y[k], from.z[k], from.r[k], from.passes[k], from.number[k]);
        self.seats[from.number[k] as usize] = at as u32;
        self.stand[last / 8].passes[k] = 0;
    }
    fn at(&mut self, n: u32) -> Option<&mut Record> {
        self.records.get_mut(n as usize)?.as_deref_mut()
    }
    pub fn change(&mut self, n: u32, r: &Record) -> bool {
        if !right(r) {
            return false;
        }
        let Some(had) = self.at(n) else { return false };
        let (was, is) = (had[ROW] >= 0, r[ROW] >= 0);
        *had = *r;
        if was != is {
            self.rise(n, was);
            self.sit(n, r);
        } else if !is {
            self.ball(n, r);
        }
        true
    }
    /// How much of it is drawn: what changes the most often (a crowd's instances).
    pub fn draws(&mut self, n: u32, count: i32, instances: i32, first: i32) -> bool {
        self.at(n).map(|r| (r[COUNT], r[INSTANCES], r[FIRST]) = (count, instances, first)).is_some()
    }
    /// Its number is given to the next one.
    pub fn take(&mut self, n: u32) -> bool {
        let Some(had) = self.records.get_mut(n as usize).and_then(Option::take) else { return false };
        self.rise(n, had[ROW] >= 0);
        self.free.push(n);
        true
    }
    /// What of the passes in `mask` is not wholly outside one of the planes (four numbers each, inside is >= 0), into `chosen`; answers how many.
    /// room: added to every radius. least: smaller ones (in the world, without the room) are left out. The same arithmetic as draw-list.js's
    /// ballAt() and outside(). What draws nothing now is chosen as well: only the host knows when a crowd has come to life.
    pub fn choose(&mut self, scene: Option<&Scene>, planes: &[[f64; 4]; 6], mask: u32, room: f64, least: f32) -> usize {
        let Orders { records, stand, move_, chosen, skip, .. } = self;
        chosen.clear();
        let least = least as f64;
        for e in stand.iter() {
            let mut inside: [bool; 8] = std::array::from_fn(|i| e.passes[i] & mask != 0 && !(e.r[i] < least));
            if inside == [false; 8] {
                continue;
            }
            let edge = e.r.map(|r| -(r + room));
            for [a, b, c, d] in planes {
                for i in 0..8 {
                    inside[i] &= !(a * e.x[i] + b * e.y[i] + c * e.z[i] + d < edge[i]);
                }
            }
            for i in 0..8 {
                if inside[i] {
                    chosen.push(e.number[i]);
                }
            }
        }
        let empty = (&[][..], &[][..]);
        let (world, flags) = scene.map_or(empty, |s| (&s.world[..], &s.flags[..]));
        for &number in move_.iter() {
            let Some(r) = &records[number as usize] else { continue };
            let row = r[ROW] as usize;
            // (A row that was given back: its thing has left the scene.)
            if r[PASSES] as u32 & mask == 0 || flags.get(row).is_none_or(|f| f & HERE == 0) {
                continue;
            }
            let m = &world[row];
            let [x, y, z] = put(m, middle(r));
            let wide = |i: usize| m[i] * m[i] + m[i + 1] * m[i + 1] + m[i + 2] * m[i + 2];
            let ball = f32::from_bits(r[RADIUS] as u32) as f64 * wide(0).max(wide(4)).max(wide(8)).sqrt();
            let edge = -(ball + room);
            if !(ball < least || planes.iter().any(|[a, b, c, d]| a * x + b * y + c * z + d < edge)) {
                chosen.push(number);
            }
        }
        skip.clear();
        skip.resize(chosen.len(), 0);
        chosen.len()
    }
    /// The records of a pass in the order they are drawn in, in `sorted`: those of the list, without one what was chosen last and not struck
    /// out. What draws nothing or is gone is left out. Without a view (a map of the sun's, which keeps only the nearest) all are equally far.
    pub fn sort(&mut self, scene: Option<&Scene>, list: Option<&[u32]>, how: u32, view: Option<&[f64; 16]>) -> usize {
        self.keys.clear();
        let (list, skip) = list.map_or((&self.chosen[..], &self.skip[..]), |l| (l, &[]));
        for (place, &number) in list.iter().enumerate() {
            if skip.get(place).is_some_and(|s| *s != 0) {
                continue;
            }
            let Some(Some(r)) = self.records.get(number as usize) else { continue };
            let clear = r[FLAGS] & CLEAR != 0;
            if r[COUNT] <= 0 || r[INSTANCES] <= 0 || how & ONLY_SOLID != 0 && clear || how & ONLY_CLEAR != 0 && !clear {
                continue;
            }
            let world = scene.and_then(|s| s.world.get(usize::try_from(r[ROW]).ok()?));
            self.keys.push(Key {
                clear,
                keeps: r[FLAGS] & KEEPS != 0,
                group: word(r[GROUP_ORDER]),
                order: word(r[RENDER_ORDER]),
                pipeline: r[PIPELINE],
                material: r[MATERIAL],
                deep: view.map_or(0.0, |v| sure(deep(v, world, middle(r)))),
                id: r[ID] as u32,
                part: r[FLAGS] >> PART,
                place: place as u32,
                number,
            });
        }
        // (All differ by their place at least, so the sort that needs no memory of its own gives the one order there is.)
        self.keys.sort_unstable_by(|a, b| compare(a, b, how & KIND != 0));
        self.sorted.clear();
        self.sorted.extend(self.keys.iter().map(|k| k.number));
        self.sorted.len()
    }
    /// The orders for `n` of the sorted ones from the `from`-th on, in `words`: nothing that is set already is set again. Nothing is taken as
    /// set when it begins, whatever the pass was told before.
    pub fn write(&mut self, pass: i32, from: usize, n: usize) -> usize {
        let Orders { records, sorted, words: out, .. } = self;
        out.clear();
        let mut set = Set::default();
        for number in sorted.iter().skip(from).take(n) {
            let Some(r) = &records[*number as usize] else { continue };
            if set.pipeline != r[PIPELINE] {
                set.pipeline = r[PIPELINE];
                out.extend([1, pass, r[PIPELINE]]);
            }
            for i in 0..GROUPS {
                let (group, many) = (r[GROUP + i], r[MANY + i] as usize);
                if group == 0 {
                    continue;
                }
                let mut now = [0; 2 + OFFSETS];
                (now[0], now[1]) = (group, many as i32);
                now[2..2 + many].copy_from_slice(&r[OFFSET + i * OFFSETS..][..many]);
                if set.groups[i] == now {
                    continue;
                }
                set.groups[i] = now;
                if many == 0 {
                    out.extend([2, pass, i as i32, group]);
                } else {
                    out.extend([3, pass, i as i32, group, many as i32]);
                    out.extend(&now[2..2 + many]);
                }
            }
            for i in 0..CORNERS {
                let now = [r[CORNER + i * 3], r[CORNER + i * 3 + 1], r[CORNER + i * 3 + 2]];
                if now[0] != 0 && set.corners[i] != now {
                    set.corners[i] = now;
                    out.extend([4, pass, i as i32, now[0], now[1], now[2]]);
                }
            }
            if r[INDEX] != 0 {
                let now = [r[INDEX], r[INDEX + 1], r[INDEX + 2], r[INDEX + 3]];
                if set.index != now {
                    set.index = now;
                    out.extend([5, pass, now[0], now[1], now[2], now[3]]);
                }
                out.extend([7, pass, r[COUNT], r[INSTANCES], r[FIRST], r[BASE], r[FIRST_INSTANCE]]);
            } else {
                out.extend([6, pass, r[COUNT], r[INSTANCES], r[FIRST], r[FIRST_INSTANCE]]);
            }
        }
        out.len()
    }
    /// The matrices of these records (without a list: of those sorted last) into their slots, as f32, and with them those of their normals.
    /// Answers how many had something new.
    /// The numbers are compared, not the walk's mark of what has moved: a thing that moved while it was out of the picture has no mark any more
    /// when it comes back, and some write into the last row of a matrix after the walk (a car's lamps, car-shine.js).
    pub fn place(&self, scene: &Scene, pages: &mut Pages, list: Option<&[u32]>) -> usize {
        let mut n = 0;
        for &number in list.unwrap_or(&self.sorted) {
            let Some(Some(r)) = self.records.get(number as usize) else { continue };
            let (Ok(row), Ok(slot), Ok(at)) = (usize::try_from(r[ROW]), u32::try_from(r[SLOT]), usize::try_from(r[MATRIX])) else { continue };
            let Some(m) = scene.world.get(row) else { continue };
            let mut fresh = pages.put(slot, at, &m.map(|v| v as f32));
            if let Ok(turn) = usize::try_from(r[TURN]) {
                let t = normals(m);
                // Each column of three has the room of four; the fourth is not ours.
                for c in 0..3 {
                    fresh |= pages.put(slot, turn + c * 4, &[t[c * 3] as f32, t[c * 3 + 1] as f32, t[c * 3 + 2] as f32]);
                }
            }
            n += fresh as usize;
        }
        n
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn record(pipeline: i32, id: i32) -> Record {
        let mut r = [0; WORDS];
        (r[PIPELINE], r[ID], r[COUNT], r[INSTANCES], r[ROW], r[SLOT], r[TURN]) = (pipeline, id, 3, 1, -1, -1, -1);
        r
    }
    fn middle_z(r: &mut Record, z: f64) {
        (r[MIDDLE + 4], r[MIDDLE + 5]) = (z.to_bits() as u32 as i32, (z.to_bits() >> 32) as i32);
    }
    const VIEW: [f64; 16] = [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0];
    fn scene(deep: &[f64]) -> Scene {
        let mut s = Scene::new(deep.len());
        for (i, z) in deep.iter().enumerate() {
            s.world[i] = VIEW;
            s.world[i][14] = *z;
        }
        s
    }
    #[test]
    fn numbers_are_used_again_and_what_is_gone_is_not_drawn() {
        let mut o = Orders::default();
        let (a, b) = (o.add(&record(1, 1)), o.add(&record(2, 2)));
        assert_eq!((a, b, o.add(&record(0, 3))), (0, 1, NONE));
        let mut wrong = record(1, 1);
        wrong[MANY + 2] = 5;
        assert!(o.add(&wrong) == NONE && !o.change(a, &wrong));
        assert!(o.take(a) && !o.take(a) && !o.change(a, &record(1, 1)) && !o.take(77));
        assert_eq!(o.sort(None, Some(&[a, b, 77]), 0, None), 1);
        assert_eq!(o.sorted, [b]);
        assert_eq!(o.add(&record(5, 5)), a);
        assert!(o.draws(b, 3, 0, 0));
        o.sort(None, Some(&[a, b]), 0, None);
        assert_eq!(o.sorted, [a]);
        // Taken away between the sorting and the writing.
        o.take(a);
        assert_eq!(o.write(9, 0, 10), 0);
    }
    #[test]
    fn solid_near_to_far_and_clear_far_to_near_within_their_orders() {
        let mut o = Orders::default();
        let s = scene(&[5.0, 1.0, 3.0, 3.0, 9.0, f64::NAN]);
        let mut add = |row: i32, id: i32, flags: i32, group: f32, order: f32| {
            let mut r = record(1, id);
            (r[ROW], r[FLAGS]) = (row, flags);
            (r[GROUP_ORDER], r[RENDER_ORDER]) = (group.to_bits() as i32, order.to_bits() as i32);
            o.add(&r)
        };
        let solid = [add(0, 10, 0, 0.0, 0.0), add(1, 11, 0, 0.0, 0.0), add(2, 13, 0, 0.0, 0.0), add(3, 12, 0, 0.0, 0.0), add(1, 14, 0, 0.0, 0.5), add(4, 15, 0, 0.0, -1.0), add(4, 16, 0, -1.0, 7.0)];
        let clear = [add(1, 20, CLEAR, 0.0, 0.0), add(0, 21, CLEAR, 0.0, 0.0), add(2, 23, CLEAR, 0.0, 0.0), add(3, 22, CLEAR, 0.0, 0.0), add(0, 24, CLEAR, 0.0, -2.0)];
        let nowhere = add(5, 1, 0, 0.0, 0.0);
        let list: Vec<u32> = clear.iter().chain(&solid).copied().collect();
        let want_solid = [solid[6], solid[5], solid[1], solid[3], solid[2], solid[0], solid[4]];
        let want_clear = [clear[4], clear[1], clear[3], clear[2], clear[0]];
        o.sort(Some(&s), Some(&list), 0, Some(&VIEW));
        assert_eq!(o.sorted, [&want_solid[..], &want_clear[..]].concat());
        o.sort(Some(&s), Some(&list), ONLY_SOLID, Some(&VIEW));
        assert_eq!(o.sorted, want_solid);
        o.sort(Some(&s), Some(&list), ONLY_CLEAR | KIND, Some(&VIEW));
        assert_eq!(o.sorted, want_clear);
        // A place that is no number counts as 0 and upsets nothing.
        o.sort(Some(&s), Some(&[solid[0], nowhere, solid[1]]), 0, Some(&VIEW));
        assert_eq!(o.sorted, [nowhere, solid[1], solid[0]]);
    }
    #[test]
    fn a_thing_twice_in_the_list_stays_in_its_order_and_the_middle_counts() {
        let mut o = Orders::default();
        let s = scene(&[1.0, 2.0]);
        // The far side of a two-sided thing first, then the near one: two records of one number.
        let mut back = record(7, 5);
        (back[ROW], back[FLAGS]) = (0, CLEAR);
        let mut front = back;
        front[PIPELINE] = 3;
        let (b, f) = (o.add(&back), o.add(&front));
        o.sort(Some(&s), Some(&[b, f]), KIND, Some(&VIEW));
        assert_eq!(o.sorted, [b, f]);
        // Its origin is nearer than the other's, its middle is not. One that stands has no row: its middle is where it is in the world.
        let (mut far, mut near, mut stands) = (record(1, 1), record(1, 2), record(1, 3));
        (far[ROW], near[ROW]) = (0, 1);
        middle_z(&mut far, 4.0);
        middle_z(&mut stands, 3.0);
        let (f, n, w) = (o.add(&far), o.add(&near), o.add(&stands));
        o.sort(Some(&s), Some(&[f, n, w]), 0, Some(&VIEW));
        assert_eq!(o.sorted, [n, w, f]);
    }
    #[test]
    fn by_kind_what_is_alike_follows_and_what_needs_its_place_comes_last() {
        let mut o = Orders::default();
        let s = scene(&[4.0, 3.0, 2.0, 1.0, 0.5, 0.2]);
        let mut add = |row: i32, pipeline: i32, material: i32, flags: i32| {
            let mut r = record(pipeline, row);
            (r[ROW], r[MATERIAL], r[FLAGS]) = (row, material, flags);
            o.add(&r)
        };
        let l = [add(0, 1, 1, 0), add(1, 2, 1, 0), add(2, 1, 2, 0), add(3, 1, 1, 0), add(4, 9, 1, KEEPS), add(5, 1, 1, KEEPS)];
        o.sort(Some(&s), Some(&l), KIND, Some(&VIEW));
        assert_eq!(o.sorted, [l[3], l[0], l[2], l[1], l[5], l[4]]);
        o.sort(Some(&s), Some(&l), 0, Some(&VIEW));
        assert_eq!(o.sorted, [l[5], l[4], l[3], l[2], l[1], l[0]]);
    }
    #[test]
    #[rustfmt::skip]
    fn only_what_is_not_set_yet_is_written() {
        let mut o = Orders::default();
        let mut a = record(11, 1);
        (a[GROUP], a[GROUP + 1], a[CORNER], a[CORNER + 2], a[INDEX], a[INDEX + 3]) = (20, 21, 30, -1, 40, -1);
        let mut b = a;
        (b[ID], b[GROUP + 1], b[FIRST], b[BASE]) = (2, 22, 6, -4);
        // With offsets, corners in the second slot too, no index.
        let mut c = b;
        (c[ID], c[INDEX], c[MANY + 1], c[OFFSET + 4], c[OFFSET + 5]) = (3, 0, 2, 256, 512);
        (c[CORNER + 3], c[CORNER + 4], c[CORNER + 5], c[FIRST_INSTANCE]) = (31, 16, 64, 5);
        let mut d = c;
        (d[ID], d[OFFSET + 5]) = (4, 768);
        let l = [a, b, c, c, d].map(|r| o.add(&r));
        o.sort(None, Some(&l), 0, None);
        o.write(8, 0, 9);
        let first = [1, 8, 11, 2, 8, 0, 20, 2, 8, 1, 21, 4, 8, 0, 30, 0, -1, 5, 8, 40, 0, 0, -1, 7, 8, 3, 1, 0, 0, 0];
        let rest = [
            2, 8, 1, 22, 7, 8, 3, 1, 6, -4, 0,
            3, 8, 1, 22, 2, 256, 512, 4, 8, 1, 31, 16, 64, 6, 8, 3, 1, 6, 5,
            6, 8, 3, 1, 6, 5,
            3, 8, 1, 22, 2, 256, 768, 6, 8, 3, 1, 6, 5,
        ];
        assert_eq!(o.words, [&first[..], &rest[..]].concat());
        // A piece of the pass begins with nothing set.
        o.write(8, 0, 1);
        assert_eq!(o.words, first);
        o.write(8, 1, 1);
        assert_eq!(o.words[..3], [1, 8, 11]);
        assert_eq!(o.write(8, 5, 1), 0);
    }
    #[test]
    fn once_warm_a_pass_takes_no_new_memory() {
        let mut o = Orders::default();
        let l: Vec<u32> = (0..500).map(|i| o.add(&record(i % 7 + 1, i))).collect();
        o.sort(None, Some(&l), KIND, None);
        o.write(1, 0, 500);
        let had = (o.keys.as_ptr(), o.sorted.as_ptr(), o.words.as_ptr());
        for _ in 0..3 {
            o.sort(None, Some(&l), KIND, None);
            o.write(1, 0, 500);
        }
        assert_eq!(had, (o.keys.as_ptr(), o.sorted.as_ptr(), o.words.as_ptr()));
    }
    #[test]
    fn a_matrix_goes_into_its_slot_when_it_is_another_and_leaves_the_rest_of_it() {
        let (mut o, mut s, mut p) = (Orders::default(), scene(&[1.0, 2.0]), Pages::new(256));
        let slot = p.take(128, 0);
        p.put(slot, 0, &[7.0; 32]);
        p.flush();
        let mut r = record(1, 1);
        // The normals from the first number on, the matrix after them.
        (r[ROW], r[SLOT], r[MATRIX], r[TURN]) = (0, slot as i32, 12, 0);
        s.world[0][0] = 2.0;
        let n = o.add(&r);
        assert_eq!(o.place(&s, &mut p, None), 0); // (nothing sorted yet)
        assert_eq!((o.place(&s, &mut p, Some(&[n])), p.flush()), (1, 1));
        let got = unsafe { std::slice::from_raw_parts(p.base(0), 32) }.to_vec();
        assert_eq!(got[..12], [0.5, 0.0, 0.0, 7.0, 0.0, 1.0, 0.0, 7.0, 0.0, 0.0, 1.0, 7.0]);
        assert_eq!((got[12], got[26], got[27], got[28]), (2.0, 1.0, 1.0, 7.0));
        assert_eq!((o.place(&s, &mut p, Some(&[n])), p.flush()), (0, 0));
        // The last row, written by the host after the walk.
        s.world[0][3] = 0.25;
        assert_eq!((o.place(&s, &mut p, Some(&[n])), p.flush()), (1, 1));
        // A place given back, a row that is none: nothing.
        p.give(slot);
        s.world[0][3] = 0.5;
        assert_eq!(o.place(&s, &mut p, Some(&[n])), 0);
        r[ROW] = 99;
        o.change(n, &r);
        assert_eq!(o.place(&s, &mut p, Some(&[n, 55])), 0);
    }
    const BOX: [[f64; 4]; 6] = [[1.0, 0.0, 0.0, 10.0], [-1.0, 0.0, 0.0, 10.0], [0.0, 1.0, 0.0, 10.0], [0.0, -1.0, 0.0, 10.0], [0.0, 0.0, 1.0, 10.0], [0.0, 0.0, -1.0, 10.0]];
    fn ball(id: i32, z: f64, radius: f32, passes: i32) -> Record {
        let mut r = record(1, id);
        middle_z(&mut r, z);
        (r[RADIUS], r[PASSES]) = (radius.to_bits() as i32, passes);
        r
    }
    #[test]
    fn what_touches_the_picture_is_chosen_by_its_passes_and_its_size() {
        let mut o = Orders::default();
        let l = [ball(0, 0.0, 1.0, 1), ball(1, 11.0, 1.0, 3), ball(2, 11.5, 1.0, 1), ball(3, 0.0, 1.0, 2), ball(4, 99.0, f32::INFINITY, 1), ball(5, 0.0, 0.25, 1)].map(|r| o.add(&r));
        let mut go = |mask, room, least| {
            o.choose(None, &BOX, mask, room, least);
            o.chosen.clone()
        };
        assert_eq!(go(1, 0.0, 0.0), [l[0], l[1], l[4], l[5]]);
        assert_eq!(go(1, 0.5, 0.5), [l[0], l[1], l[2], l[4]]);
        assert_eq!(go(2, 0.0, 0.0), [l[1], l[3]]);
        assert!(go(4, 0.0, 0.0).is_empty());
        // Struck out by the host.
        assert_eq!((o.choose(None, &BOX, 1, 0.0, 0.0), &o.skip[..]), (4, &[0; 4][..]));
        o.skip[1] = 1;
        o.sort(None, None, 0, None);
        assert_eq!(o.sorted, [l[0], l[4], l[5]]);
    }
    #[test]
    fn with_a_row_the_ball_goes_with_its_thing_and_grows_with_it() {
        let (mut o, mut s) = (Orders::default(), scene(&[0.0, 0.0, 0.0]));
        s.flags = vec![HERE, HERE, 0];
        let l: Vec<u32> = (0..3).map(|i| {
            let mut r = ball(i, 2.0, 1.0, 1);
            r[ROW] = i;
            o.add(&r)
        }).collect();
        let mut go = |s: &Scene| {
            o.choose(Some(s), &BOX, 1, 0.0, 0.0);
            o.chosen.clone()
        };
        assert_eq!(go(&s), l[..2]);
        // Its middle at 11.5, its radius 1; twice as wide it reaches in again.
        s.world[0][14] = 9.5;
        assert_eq!(go(&s), l[1..2]);
        s.world[0][0] = 2.0;
        assert_eq!(go(&s), l[..2]);
        assert_eq!(o.choose(None, &BOX, 1, 0.0, 0.0), 0);
        // It stands from now on, and moves again.
        assert!(o.change(l[0], &ball(0, 0.0, 1.0, 1)));
        assert_eq!((o.choose(None, &BOX, 1, 0.0, 0.0), o.chosen[0]), (1, l[0]));
        let mut r = ball(0, 0.0, 1.0, 1);
        r[ROW] = 1;
        assert!(o.change(l[0], &r));
        assert_eq!((o.choose(None, &BOX, 1, 0.0, 0.0), o.choose(Some(&s), &BOX, 1, 0.0, 0.0)), (0, 2));
    }
    #[test]
    fn whatever_comes_and_goes_everybody_has_a_seat_of_its_own() {
        let mut o = Orders::default();
        let mut s = scene(&[0.0; 4]);
        s.flags = vec![HERE; 4];
        let (mut live, mut a) = (std::collections::BTreeMap::new(), 9u32);
        for _ in 0..3000 {
            a = a.wrapping_mul(1103515245).wrapping_add(12345);
            let (what, z, row) = (a >> 16 & 7, (a >> 20 & 31) as f64, (a >> 25 & 7) as i32 - 4);
            let mut r = ball(1, z, 1.0, 1);
            r[ROW] = row.max(-1);
            let inside = z <= 11.0;
            let some = live.keys().nth(a as usize % live.len().max(1)).copied();
            match (what, some) {
                (0..=3, _) | (_, None) => assert_eq!(live.insert(o.add(&r), inside), None),
                (4, Some(n)) => assert!(o.change(n, &r) && live.insert(n, inside).is_some()),
                (_, Some(n)) => assert!(o.take(n) && live.remove(&n).is_some()),
            }
            o.choose(Some(&s), &BOX, 1, 0.0, 0.0);
            let mut got = o.chosen.clone();
            got.sort();
            assert_eq!(got, live.iter().filter(|(_, i)| **i).map(|(n, _)| *n).collect::<Vec<_>>());
        }
    }
    #[test]
    fn the_draws_of_one_thing_stay_in_their_order_whatever_their_seats() {
        let mut o = Orders::default();
        let gone = o.add(&ball(1, 0.0, 1.0, 1));
        let (mut far, mut near) = (ball(5, 0.0, 1.0, 1), ball(5, 0.0, 1.0, 1));
        (far[FLAGS], near[FLAGS]) = (CLEAR, CLEAR | 1 << PART);
        let (f, n) = (o.add(&far), o.add(&near));
        o.take(gone);
        o.choose(None, &BOX, 1, 0.0, 0.0);
        assert_eq!(o.chosen, [n, f]);
        o.sort(None, None, 0, None);
        assert_eq!(o.sorted, [f, n]);
    }
}
