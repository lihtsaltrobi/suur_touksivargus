//! The small things of a map tile joined into a few big meshes (public/tuum-join.js): what prims-art.js batching(), street-model.js
//! gather() and facade-kits.js meshes() do, on rows of numbers. Every number comes out as JavaScript makes it, to the last bit: the sums are in
//! f64 in three.js's own order and rounded once, where they are written down. A job owns its numbers, so it can run on any thread.
use std::sync::Arc;

/// f64 of a part: its matrix in the world (16), its colour (3), the height of the ground under it, its seed.
const ROW: usize = 21;
/// u32 of a part: its shape, FLAGS, its tone (a model's: where the tones of its areas begin), where its drops begin.
const MARK: usize = 4;
/// f64 before the drops: from the world into the tile (16), the side of a square, the corners a mesh may have, how many corners of a
/// shape go along with the models, whether the things show grime, how much.
const RULES: usize = 21;
/// f64 of a part of a wall (facade-kit-parts.js STRIDE).
const KIT: usize = 27;
/// u32 of a mesh: its kind (0 instances, 1 the models' shape, 2 instances of wall parts), shape, count (instances or corners), how many
/// of them (or of the faces' corners) cast a shadow, where its parts begin in `order` (of kind 2: which list it is), how many parts, the faces' corners
/// that cast none and those of glass, and where its six lists begin in `data`: 0 matrix, colour, ground and grime, seeds; 1 places, normals, tones,
/// ground and grime, seeds, index; 2 matrix, colour, scale, ground and grime, seeds, how soon it goes flat.
const MESH: usize = 14;
/// f64 of a mesh: its middle (kind 2: how far its scale reaches to each side), one unused, the ball round it.
const BOUNDS: usize = 8;
/// u32 of a part in the models' mesh: its two stretches of corners and faces.
const STRETCH: usize = 11;
pub const NONE: u32 = u32::MAX;
// A shape.
const MODEL: u32 = 1; // a model of street-model.js: it brings its own colours and which of it casts
const APART: u32 = 2; // never goes along with the models (the lit boxes)
// A part.
const CASTS: u32 = 1;
const GLASS: u32 = 2;
const PINNED: u32 = 4; // somebody looks it up by its place among the instances (a petrol pump)

pub struct Shape {
    flags: u32,
    /// How many corners and faces' corners cast a shadow: those first, then the glass.
    cast: usize,
    cast_faces: usize,
    pos: Vec<f32>,
    way: Vec<f32>,
    index: Vec<u32>,
    /// Where each area of one colour begins, and how many corners it has.
    areas: Vec<[u32; 2]>,
    /// The corners that stand on the ground, each let down by a drop of its own.
    feet: Vec<u32>,
    ball: [f64; 4],
}
impl Shape {
    fn corners(&self) -> usize {
        self.pos.len() / 3
    }
}

#[derive(Default)]
pub struct Shapes(Vec<Arc<Shape>>);
impl Shapes {
    /// `head`: corners, faces' corners, cast, cast_faces, areas, feet, flags, one unused; `body`: the places and the normals (f32), the index, the areas, the feet.
    pub fn add(&mut self, head: &[u32; 8], body: &[u32]) -> u32 {
        let [n, faces, cast, cast_faces, areas, feet, flags, _] = head.map(|v| v as usize);
        if body.len() < n * 6 + faces + areas * 2 + feet {
            return NONE;
        }
        let (pos, rest) = body.split_at(n * 3);
        let (way, rest) = rest.split_at(n * 3);
        let (index, rest) = rest.split_at(faces);
        let (areas, rest) = rest.split_at(areas * 2);
        let floats = |l: &[u32]| l.iter().map(|&v| f32::from_bits(v)).collect::<Vec<f32>>();
        let whole = |from: u32, count: u32| from as usize + count as usize <= n;
        let (pos, feet) = (floats(pos), &rest[..feet]);
        // What reaches out of itself would stop the whole game later on.
        if cast > n || cast_faces > faces || index.iter().chain(feet).any(|&i| i as usize >= n) || areas.chunks_exact(2).any(|a| !whole(a[0], a[1])) {
            return NONE;
        }
        self.0.push(Arc::new(Shape {
            flags: flags as u32,
            cast,
            cast_faces,
            ball: ball_of(&pos),
            pos,
            way: floats(way),
            index: index.to_vec(),
            areas: areas.chunks_exact(2).map(|a| [a[0], a[1]]).collect(),
            feet: feet.to_vec(),
        }));
        self.0.len() as u32 - 1
    }
}

pub struct Input {
    /// 0: a tile's things, 1: the parts of its walls.
    kind: u32,
    pub rows: Vec<f64>,
    pub marks: Vec<u32>,
    pub more: Vec<f64>,
}
#[derive(Default)]
pub struct Output {
    pub meshes: Vec<u32>,
    pub bounds: Vec<f64>,
    /// The parts in the order they went into the meshes.
    pub order: Vec<u32>,
    pub stretches: Vec<u32>,
    pub data: Vec<u32>,
}

/// One tile's work: filled in by the host, done here or on a thread of its own, then read by the host.
pub struct Job {
    pub input: Input,
    pub output: Output,
    state: u32,
    thread: Option<std::thread::JoinHandle<Option<Output>>>,
}
pub const WAITS: u32 = 0;
pub const DONE: u32 = 1;
pub const FAILED: u32 = 2;
impl Job {
    pub fn new(kind: u32, rows: usize, marks: usize, more: usize) -> Job {
        Job { input: Input { kind, rows: vec![0.0; rows], marks: vec![0; marks], more: vec![0.0; more] }, output: Output::default(), state: WAITS, thread: None }
    }
    /// The input is used up by it.
    pub fn go(&mut self, shapes: &Shapes, apart: bool) {
        let input = std::mem::replace(&mut self.input, Input { kind: 0, rows: vec![], marks: vec![], more: vec![] });
        // WebAssembly has no threads here (the live page is not isolated): there a worker calls this.
        if apart && cfg!(not(target_arch = "wasm32")) {
            let (own, input) = (shapes.0.clone(), Arc::new(input));
            let theirs = input.clone();
            match std::thread::Builder::new().name("tuum join".into()).spawn(move || run(&own, &theirs)) {
                Ok(t) => self.thread = Some(t),
                Err(_) => self.end(run(&shapes.0, &input)),
            }
        } else {
            self.end(run(&shapes.0, &input))
        }
    }
    fn end(&mut self, output: Option<Output>) {
        self.state = if output.is_some() { DONE } else { FAILED };
        self.output = output.unwrap_or_default();
    }
    pub fn ready(&mut self) -> u32 {
        if self.thread.as_ref().is_some_and(|t| t.is_finished()) {
            self.wait()
        }
        self.state
    }
    pub fn wait(&mut self) {
        if let Some(t) = self.thread.take() {
            self.end(t.join().unwrap_or(None))
        }
    }
}
fn run(shapes: &[Arc<Shape>], input: &Input) -> Option<Output> {
    match input.kind {
        0 => things(shapes, input),
        1 => walls(shapes, input),
        _ => None,
    }
}

// Mathematics as three.js has it: the order of the sums decides the last bit.
type Matrix = [f64; 16];
fn times(a: &Matrix, b: &[f64]) -> Matrix {
    let mut out = [0.0; 16];
    for r in 0..4 {
        for c in 0..4 {
            out[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
        }
    }
    out
}
/// Matrix3.getNormalMatrix: the inverse of the upper left, turned over.
fn turn_of(m: &Matrix) -> [f64; 9] {
    let (e, i, s, r, n, a, o, h, l) = (m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]);
    let (c, u, d) = (l * n - a * h, a * o - l * r, h * r - n * o);
    let p = e * c + i * u + s * d;
    if p == 0.0 {
        return [0.0; 9];
    }
    let k = 1.0 / p;
    [c * k, u * k, d * k, (s * h - l * i) * k, (l * e - s * o) * k, (i * o - h * e) * k, (a * i - s * n) * k, (s * r - a * e) * k, (n * e - i * r) * k]
}
/// Math.round into an Int8Array.
fn byte(v: f64) -> u8 {
    let low = v.floor();
    (if v - low >= 0.5 { low + 1.0 } else { low }) as i32 as u8
}
/// What a crowd of points takes up, as Box3 and Sphere of three.js reckon it.
struct Span([f64; 3], [f64; 3]);
impl Span {
    fn new() -> Span {
        Span([f64::INFINITY; 3], [f64::NEG_INFINITY; 3])
    }
    fn add(&mut self, p: [f64; 3]) {
        for k in 0..3 {
            self.0[k] = self.0[k].min(p[k]);
            self.1[k] = self.1[k].max(p[k]);
        }
    }
    fn middle(&self) -> [f64; 3] {
        if (0..3).any(|k| self.1[k] < self.0[k]) {
            return [0.0; 3];
        }
        [0, 1, 2].map(|k| (self.0[k] + self.1[k]) * 0.5)
    }
}
fn point(l: &[f32], i: usize) -> [f64; 3] {
    [l[i * 3] as f64, l[i * 3 + 1] as f64, l[i * 3 + 2] as f64]
}
/// BufferGeometry.computeBoundingSphere.
fn ball_of(pos: &[f32]) -> [f64; 4] {
    let mut span = Span::new();
    for i in 0..pos.len() / 3 {
        span.add(point(pos, i));
    }
    let c = span.middle();
    let mut far = 0f64;
    for i in 0..pos.len() / 3 {
        let [x, y, z] = point(pos, i);
        let (x, y, z) = (c[0] - x, c[1] - y, c[2] - z);
        far = far.max(x * x + y * y + z * z);
    }
    [c[0], c[1], c[2], far.sqrt()]
}
/// InstancedMesh.computeBoundingSphere: the ball round the balls of all, from the matrices as they were written down.
fn crowd(matrices: &[f32], ball: &[f64; 4]) -> [f64; 4] {
    let mut all = [0.0, 0.0, 0.0, -1.0];
    let widen = |all: &mut [f64; 4], p: [f64; 3]| {
        if all[3] < 0.0 {
            *all = [p[0], p[1], p[2], 0.0];
            return;
        }
        let d = [p[0] - all[0], p[1] - all[1], p[2] - all[2]];
        let far = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        if far > all[3] * all[3] {
            let l = far.sqrt();
            let more = 0.5 * (l - all[3]);
            for k in 0..3 {
                all[k] += d[k] * (more / l);
            }
            all[3] += more;
        }
    };
    for m in matrices.chunks_exact(16) {
        let m: Matrix = std::array::from_fn(|k| m[k] as f64);
        let [x, y, z, r] = *ball;
        let w = 1.0 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
        let c = [0, 1, 2].map(|k| (m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]) * w);
        let long = [0, 4, 8].map(|k| m[k] * m[k] + m[k + 1] * m[k + 1] + m[k + 2] * m[k + 2]);
        let r = r * long[0].max(long[1]).max(long[2]).sqrt();
        if r < 0.0 {
            continue;
        }
        if all[3] < 0.0 {
            all = [c[0], c[1], c[2], r];
        } else if all[0] == c[0] && all[1] == c[1] && all[2] == c[2] {
            all[3] = all[3].max(r);
        } else {
            let d = [c[0] - all[0], c[1] - all[1], c[2] - all[2]];
            let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt();
            let k = 1.0 / if l == 0.0 { 1.0 } else { l };
            let d = d.map(|v| v * k * r);
            widen(&mut all, [c[0] + d[0], c[1] + d[1], c[2] + d[2]]);
            widen(&mut all, [c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
        }
    }
    all
}

/// Room for lists of numbers one after another in the one long list the host reads them from.
struct Room<'a> {
    rest: &'a mut [u32],
    at: usize,
}
impl<'a> Room<'a> {
    fn words(&mut self, n: usize) -> (&'a mut [u32], u32) {
        let (own, rest) = std::mem::take(&mut self.rest).split_at_mut(n);
        self.rest = rest;
        self.at += n;
        (own, (self.at - n) as u32)
    }
    fn floats(&mut self, n: usize) -> (&'a mut [f32], u32) {
        let (own, at) = self.words(n);
        // SAFETY: an f32 is as long and lies as a u32 does, and every pattern of bits is one.
        (unsafe { &mut *(own as *mut [u32] as *mut [f32]) }, at)
    }
}

struct Square {
    i: i64,
    j: i64,
    list: Vec<u32>,
}
/// batch-rules.js together(): the squares that share a mesh, walked row by row, there and back.
fn together(cells: &[Square], corners: usize, limit: f64) -> Vec<Vec<usize>> {
    let mut order: Vec<usize> = (0..cells.len()).collect();
    order.sort_by(|&a, &b| {
        let (a, b) = (&cells[a], &cells[b]);
        a.i.cmp(&b.i).then(if a.i % 2 != 0 { b.j.cmp(&a.j) } else { a.j.cmp(&b.j) })
    });
    let (mut out, mut sum) = (Vec::<Vec<usize>>::new(), 0);
    for k in order {
        let size = cells[k].list.len() * corners;
        match out.last_mut() {
            Some(last) if (sum + size) as f64 <= limit => {
                last.push(k);
                sum += size
            }
            _ => {
                out.push(vec![k]);
                sum = size
            }
        }
    }
    out
}

struct Tile<'a> {
    shapes: &'a [Arc<Shape>],
    input: &'a Input,
    into: Matrix,
    drops: &'a [f64],
}
impl Tile<'_> {
    fn row(&self, p: u32) -> &[f64] {
        &self.input.rows[p as usize * ROW..][..ROW]
    }
    fn mark(&self, p: u32) -> &[u32] {
        &self.input.marks[p as usize * MARK..][..MARK]
    }
    fn shape(&self, p: u32) -> &Shape {
        &self.shapes[self.mark(p)[0] as usize]
    }
}
// Whether every number that points somewhere points inside.
fn sound(t: &Tile, parts: usize) -> bool {
    (0..parts as u32).all(|p| {
        let m = t.mark(p);
        let Some(s) = t.shapes.get(m[0] as usize) else { return false };
        s.flags & MODEL == 0 || m[2] as usize + s.areas.len() <= t.input.marks.len() && (m[3] == NONE || m[3] as usize + s.feet.len() <= t.drops.len())
    })
}

fn things(shapes: &[Arc<Shape>], input: &Input) -> Option<Output> {
    let parts = input.rows.len() / ROW;
    if input.more.len() < RULES || input.marks.len() < parts * MARK {
        return None;
    }
    let (rules, drops) = input.more.split_at(RULES);
    let t = Tile { shapes, input, into: std::array::from_fn(|k| rules[k]), drops };
    let &[cell, most, fold, dirty, grime] = &rules[16..] else { return None };
    if !sound(&t, parts) {
        return None;
    }
    // The parts by their shape and by the square they stand in, both in the order they came.
    let (mut models, mut clear, mut bins) = (vec![], vec![], Vec::<(u32, Vec<Square>)>::new());
    for p in 0..parts as u32 {
        let (row, m) = (t.row(p), t.mark(p));
        if t.shape(p).flags & MODEL != 0 {
            models.push(p);
            continue;
        }
        if m[1] & GLASS != 0 {
            clear.push(p);
            continue;
        }
        let square = |v: f64| if cell != 0.0 { ((v + cell / 2.0) / cell).floor() as i64 } else { 0 };
        let (i, j) = (square(row[12]), square(row[14]));
        let k = bins.iter().position(|b| b.0 == m[0]).unwrap_or_else(|| {
            bins.push((m[0], vec![]));
            bins.len() - 1
        });
        let cells = &mut bins[k].1;
        match cells.iter_mut().find(|c| c.i == i && c.j == j) {
            Some(c) => c.list.push(p),
            None => cells.push(Square { i, j, list: vec![p] }),
        }
    }
    let mut items = std::mem::take(&mut models);
    if !items.is_empty() {
        // A shape with few parts left goes along with the models.
        bins.retain(|(shape, cells)| {
            let (s, n) = (&shapes[*shape as usize], cells.iter().map(|c| c.list.len()).sum::<usize>());
            let stays = s.flags & APART != 0 || (n * s.corners()) as f64 > fold || cells.iter().flat_map(|c| &c.list).any(|&p| t.mark(p)[1] & PINNED != 0);
            if !stays {
                items.extend(cells.iter().flat_map(|c| &c.list));
            }
            stays
        });
    }
    items.extend(clear);
    // What each mesh holds: what casts no shadow goes last, and the shadow maps draw only what is before it.
    let mut lists = vec![];
    for (shape, cells) in &bins {
        for group in together(cells, shapes[*shape as usize].corners(), most) {
            let all = || group.iter().flat_map(|&k| &cells[k].list).copied();
            let mut list: Vec<u32> = all().filter(|&p| t.mark(p)[1] & CASTS != 0).collect();
            let casting = list.len();
            list.extend(all().filter(|&p| t.mark(p)[1] & CASTS == 0));
            lists.push((*shape, casting, list));
        }
    }
    let foot = |shape: u32| dirty != 0.0 && shapes[shape as usize].flags & APART == 0;
    let total: usize = lists.iter().map(|(s, _, l)| l.len() * if foot(*s) { 22 } else { 19 }).sum();
    let sizes = Sizes::of(&t, &items);
    let mut data = vec![0u32; total + sizes.words()];
    let mut out = Output::default();
    let mut room = Room { rest: &mut data, at: 0 };
    if !items.is_empty() {
        furniture(&t, &items, &sizes, if dirty != 0.0 { grime } else { 0.0 }, &mut room, &mut out);
    }
    for (shape, casting, list) in &lists {
        let n = list.len();
        let (matrix, at) = room.floats(n * 16);
        let (colour, colour_at) = room.floats(n * 3);
        let mut mesh: [u32; MESH] = [0, *shape, n as u32, *casting as u32, out.order.len() as u32, n as u32, 0, 0, at, colour_at, NONE, NONE, NONE, NONE];
        for (i, &p) in list.iter().enumerate() {
            let (row, m) = (t.row(p), times(&t.into, t.row(p)));
            for k in 0..16 {
                matrix[i * 16 + k] = m[k] as f32;
            }
            for k in 0..3 {
                colour[i * 3 + k] = row[16 + k] as f32;
            }
        }
        if foot(*shape) {
            let (dirt, dirt_at) = room.floats(n * 2);
            let (seeds, seeds_at) = room.floats(n);
            (mesh[10], mesh[11]) = (dirt_at, seeds_at);
            for (i, &p) in list.iter().enumerate() {
                let row = t.row(p);
                (dirt[i * 2], dirt[i * 2 + 1], seeds[i]) = (row[19] as f32, grime as f32, row[20] as f32);
            }
        }
        out.meshes.extend(mesh);
        let ball = crowd(matrix, &shapes[*shape as usize].ball);
        out.bounds.extend([0.0; 3].iter().chain(&[0.0]).chain(&ball));
        out.order.extend(list);
    }
    out.data = data;
    Some(out)
}

#[derive(Default)]
struct Sizes {
    corners: usize,
    cast: usize,
    open: usize,
    clear: usize,
}
impl Sizes {
    fn of(t: &Tile, items: &[u32]) -> Sizes {
        let mut s = Sizes::default();
        for &p in items {
            let (q, flags) = (t.shape(p), t.mark(p)[1]);
            let faces = q.index.len();
            s.corners += q.corners();
            if q.flags & MODEL != 0 {
                s.cast += q.cast_faces;
                s.clear += faces - q.cast_faces;
            } else if flags & GLASS != 0 {
                s.clear += faces;
            } else if flags & CASTS != 0 {
                s.cast += faces;
            } else {
                s.open += faces;
            }
        }
        s
    }
    fn faces(&self) -> usize {
        self.cast + self.open + self.clear
    }
    /// An index of more than 65535 corners needs whole words, as in street-model.js.
    fn wide(&self) -> bool {
        self.corners > 65535
    }
    fn index_words(&self) -> usize {
        if self.wide() {
            self.faces()
        } else {
            self.faces().div_ceil(2)
        }
    }
    fn words(&self) -> usize {
        self.corners * 8 + self.index_words()
    }
}
enum Index<'a> {
    Wide(&'a mut [u32]),
    Short(&'a mut [u16]),
}
impl Index<'_> {
    fn put(&mut self, at: usize, from: usize, list: &[u32]) {
        match self {
            Index::Wide(l) => l[at..at + list.len()].iter_mut().zip(list).for_each(|(o, &i)| *o = from as u32 + i),
            Index::Short(l) => l[at..at + list.len()].iter_mut().zip(list).for_each(|(o, &i)| *o = (from as u32 + i) as u16),
        }
    }
}
/// street-model.js gather(): the models and what goes along with them as one shape: what casts, what does not, the glass.
fn furniture(t: &Tile, items: &[u32], sizes: &Sizes, grime: f64, room: &mut Room, out: &mut Output) {
    let matrices: Vec<Matrix> = items.iter().map(|&p| times(&t.into, t.row(p))).collect();
    // Counted from their middle: far from the centre of the map a single number is too coarse for them.
    let mut mid = [0.0; 3];
    for m in &matrices {
        for k in 0..3 {
            mid[k] += m[12 + k];
        }
    }
    let mid = mid.map(|v| v * (1.0 / items.len() as f64));
    let n = sizes.corners;
    let (pos, pos_at) = room.floats(n * 3);
    let (way, way_at) = room.words(n);
    let (tint, tint_at) = room.words(n);
    let (dirt, dirt_at) = room.floats(n * 2);
    let (seeds, seeds_at) = room.floats(n);
    let (words, index_at) = room.words(sizes.index_words());
    let mut index = if sizes.wide() {
        Index::Wide(words)
    } else {
        // SAFETY: two u16 to a u32, and every pattern of bits is one.
        Index::Short(unsafe { std::slice::from_raw_parts_mut(words.as_mut_ptr().cast(), words.len() * 2) })
    };
    let (mut from, mut next, mut last, mut pane) = (0, 0, sizes.cast, sizes.cast + sizes.open);
    let mut low = vec![];
    for (&p, e) in items.iter().zip(&matrices) {
        let (s, row, mark, shape) = (turn_of(e), t.row(p), t.mark(p), t.shape(p));
        let (own, model) = (shape.corners(), shape.flags & MODEL != 0);
        low.clear();
        if model && mark[3] != NONE {
            low.resize(own, 0.0);
            for (k, &i) in shape.feet.iter().enumerate() {
                low[i as usize] = t.drops[mark[3] as usize + k];
            }
        }
        let (ground, grime, seed) = (row[19] as f32, grime as f32, row[20] as f32);
        for i in 0..own {
            let ([x, mut y, z], [a, b, c], at) = (point(&shape.pos, i), point(&shape.way, i), from + i);
            if let Some(d) = low.get(i) {
                y -= d;
            }
            for k in 0..3 {
                pos[at * 3 + k] = (e[k] * x + e[k + 4] * y + e[k + 8] * z + e[k + 12] - mid[k]) as f32;
            }
            let [u, h, d] = [0, 1, 2].map(|k| s[k] * a + s[k + 3] * b + s[k + 6] * c);
            let long = (u * u + h * h + d * d).sqrt();
            let l = 1.0 / if long == 0.0 || long.is_nan() { 1.0 } else { long };
            way[at] = u32::from_le_bytes([byte(u * l * 127.0), byte(h * l * 127.0), byte(d * l * 127.0), 0]);
            (dirt[at * 2], dirt[at * 2 + 1], seeds[at]) = (ground, grime, seed);
        }
        if model {
            for (k, a) in shape.areas.iter().enumerate() {
                tint[from + a[0] as usize..][..a[1] as usize].fill(t.input.marks[mark[2] as usize + k]);
            }
        } else {
            tint[from..from + own].fill(mark[2]);
        }
        // The faces: what casts first in the shape, the rest behind it, the glass last.
        let see = model || mark[1] & GLASS != 0;
        let faces = shape.index.len();
        let solid = if model {
            shape.cast_faces
        } else if mark[1] & CASTS != 0 && !see {
            faces
        } else {
            0
        };
        let behind = if see { &mut pane } else { &mut last };
        index.put(next, from, &shape.index[..solid]);
        index.put(*behind, from, &shape.index[solid..]);
        let cast = if model { shape.cast } else { 0 };
        let (first, rest) = (if model { cast } else { own }, own - cast);
        let two: [usize; STRETCH] = [(solid > 0) as usize, from, first, next, solid, (solid < faces) as usize, from + cast, rest, *behind, faces - solid, see as usize];
        out.stretches.extend(two.map(|v| v as u32));
        next += solid;
        *behind += faces - solid;
        from += own;
    }
    out.meshes.extend([1, 0, n as u32, sizes.cast as u32, out.order.len() as u32, items.len() as u32, sizes.open as u32, sizes.clear as u32]);
    out.meshes.extend([pos_at, way_at, tint_at, dirt_at, seeds_at, index_at]);
    out.bounds.extend(mid.iter().chain(&[0.0]).chain(&ball_of(pos)));
    out.order.extend(items);
}

/// facade-kits.js meshes(): each list of a square's wall parts as the lists of an instanced mesh. A low part gives way to the spots kept free.
/// marks: of each list its shape and how many parts it has; more: x, z, radius of each spot.
fn walls(shapes: &[Arc<Shape>], input: &Input) -> Option<Output> {
    let parts: usize = input.marks.chunks_exact(2).map(|m| m[1] as usize).sum();
    if input.rows.len() < parts * KIT || input.marks.chunks_exact(2).any(|m| m[0] as usize >= shapes.len()) {
        return None;
    }
    let taken = |x: f64, z: f64| {
        input.more.chunks_exact(3).any(|k| {
            let (dx, dz, r) = (x - k[0], z - k[1], k[2] + 1.2);
            dx * dx + dz * dz < r * r
        })
    };
    let (mut out, mut from, mut lists) = (Output::default(), 0, vec![]);
    for (k, m) in input.marks.chunks_exact(2).enumerate() {
        let list = &input.rows[from * KIT..][..m[1] as usize * KIT];
        from += m[1] as usize;
        let stays: Vec<&[f64]> = list.chunks_exact(KIT).filter(|p| p[24] == 0.0 || !taken(p[12], p[14])).collect();
        if !stays.is_empty() {
            lists.push((k, m[0], stays));
        }
    }
    let mut data = vec![0u32; lists.iter().map(|l| l.2.len() * 26).sum()];
    let mut room = Room { rest: &mut data, at: 0 };
    for (k, shape, stays) in lists {
        let n = stays.len();
        let mut mesh: [u32; MESH] = [2, shape, n as u32, 0, k as u32, n as u32, 0, 0, 0, 0, 0, 0, 0, 0];
        // The matrix, the colour, the scale, the grime, the seed, how soon it goes flat: where each is among a part's numbers.
        for (q, (at, size)) in [(0, 16), (16, 3), (19, 3), (22, 2), (25, 1), (26, 1)].into_iter().enumerate() {
            let (list, start) = room.floats(n * size);
            for (own, p) in list.chunks_exact_mut(size).zip(&stays) {
                own.iter_mut().zip(&p[at..at + size]).for_each(|(o, &v)| *o = v as f32);
            }
            mesh[8 + q] = start;
            if q == 0 {
                out.bounds.extend([0.0; 4]);
                out.bounds.extend(crowd(list, &shapes[shape as usize].ball));
            }
            if q == 2 {
                // How far its scale reaches to each side, for boxes.js pushed().
                let first = out.bounds.len() - BOUNDS;
                for (i, v) in list.iter().enumerate() {
                    out.bounds[first + i % 3] = out.bounds[first + i % 3].max((*v as f64).abs());
                }
            }
        }
        out.meshes.extend(mesh);
    }
    out.data = data;
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn shapes() -> Shapes {
        let mut s = Shapes::default();
        let words = |f: &[f32], w: &[u32]| f.iter().map(|v| v.to_bits()).chain(w.iter().copied()).collect::<Vec<u32>>();
        let (pos, way) = ([0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0f32], [0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0f32]);
        let both = [pos, way].concat();
        assert_eq!(s.add(&[3, 3, 0, 0, 0, 0, 0, 0], &words(&both, &[0, 1, 2])), 0);
        // A model of two areas that stands on its first two corners.
        assert_eq!(s.add(&[3, 3, 3, 3, 2, 2, MODEL, 0], &words(&both, &[0, 1, 2, 0, 2, 2, 1, 0, 1])), 1);
        assert_eq!(s.add(&[3, 3, 0, 0, 0, 0, 0, 0], &words(&both, &[0, 1, 3])), NONE, "a corner that is not there");
        s
    }
    fn job(parts: &[(u32, u32, f64)], fold: f64) -> Job {
        let mut j = Job::new(0, parts.len() * ROW, parts.len() * MARK + 2, RULES + 2);
        for (i, &(shape, flags, x)) in parts.iter().enumerate() {
            let row = &mut j.input.rows[i * ROW..][..ROW];
            for k in [0, 5, 10, 15] {
                row[k] = 1.0;
            }
            (row[12], row[16], row[19], row[20]) = (x, 0.5, 7.0, 0.25);
            j.input.marks[i * MARK..][..MARK].copy_from_slice(&[shape, flags, if shape == 1 { (parts.len() * MARK) as u32 } else { 9 }, if shape == 1 { 0 } else { NONE }]);
        }
        let tail = parts.len() * MARK;
        j.input.marks[tail..].copy_from_slice(&[11, 22]);
        for k in [0, 5, 10, 15] {
            j.input.more[k] = 1.0;
        }
        j.input.more[16..].copy_from_slice(&[100.0, 6.0, fold, 1.0, 1.5, 0.5, 0.0]);
        j
    }
    #[test]
    fn squares_share_a_mesh_up_to_the_most_and_what_casts_comes_first() {
        let s = shapes();
        let mut j = job(&[(0, 0, 0.0), (0, CASTS, 1.0), (0, CASTS, 400.0)], 0.0);
        j.go(&s, false);
        assert_eq!(j.ready(), DONE);
        let o = &j.output;
        // Three corners each, six at most: the first square is full.
        assert_eq!((o.meshes.len(), &o.meshes[..6], &o.meshes[14..20]), (28, &[0, 0, 2, 1, 0, 2][..], &[0, 0, 1, 1, 2, 1][..]));
        assert_eq!(o.order, [1, 0, 2]);
        assert_eq!(f32::from_bits(o.data[12]), 1.0);
    }
    #[test]
    fn a_model_takes_a_few_parts_along_and_its_feet_go_down_on_any_thread() {
        let s = shapes();
        for apart in [false, true] {
            let mut j = job(&[(0, 0, 0.0), (1, CASTS, 4.0)], 100.0);
            j.go(&s, apart);
            j.wait();
            assert_eq!(j.ready(), DONE);
            let o = &j.output;
            assert_eq!((o.meshes.len(), o.meshes[0], &o.meshes[2..8]), (14, 1, &[6, 3, 0, 2, 3, 0][..]));
            assert_eq!((&o.order[..], &o.bounds[..3]), (&[1, 0][..], &[2.0, 0.0, 0.0][..]));
            // The first foot half a metre down, and the areas in their colours.
            assert_eq!([0, 1, 2].map(|k| f32::from_bits(o.data[k])), [2.0, -0.5, 0.0]);
            assert_eq!(&o.data[o.meshes[10] as usize..][..6], [11, 11, 22, 9, 9, 9]);
            assert_eq!(o.stretches[..11], [1, 0, 3, 0, 3, 0, 3, 0, 6, 0, 1]);
        }
    }
    #[test]
    fn what_points_outside_fails_and_stops_nothing() {
        let s = shapes();
        let mut j = job(&[(5, 0, 0.0)], 0.0);
        j.go(&s, false);
        assert_eq!(j.ready(), FAILED);
        let mut j = job(&[(1, 0, 0.0)], 0.0);
        j.input.marks[2] = 400;
        j.go(&s, true);
        j.wait();
        assert_eq!(j.ready(), FAILED);
    }
    #[test]
    fn a_low_part_of_a_wall_gives_way_to_a_free_spot() {
        let s = shapes();
        let mut j = Job::new(1, 2 * KIT, 2, 3);
        for i in 0..2 {
            let p = &mut j.input.rows[i * KIT..][..KIT];
            for k in [0, 5, 10, 15] {
                p[k] = 2.0;
            }
            (p[15], p[19], p[24], p[25]) = (1.0, -3.0, (i == 0) as u32 as f64, i as f64);
        }
        j.input.marks.copy_from_slice(&[0, 2]);
        j.input.more.copy_from_slice(&[1.0, 0.0, 0.0]);
        j.go(&s, false);
        assert_eq!(j.ready(), DONE);
        let o = &j.output;
        assert_eq!((o.meshes[2], f32::from_bits(o.data[o.meshes[12] as usize]), o.bounds[0]), (1, 1.0, 3.0));
    }
}
