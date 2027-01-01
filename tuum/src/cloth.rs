//! Cloth in the wind (docs/cloth.md): a grid of points with weight, held together by position constraints in small steps (XPBD) and moved by its
//! weight and by the air that meets each triangle. It knows nothing of flags: a shape, the points that are held, and round solids. public/cloth-flags.js
//! hangs the game's flags on it.
//!
//! Places are counted from the hoist (where the first pin hangs) in the world's directions, so a cloth on a bus at 200 km/h is reckoned as one that
//! stands in a wind. No sin, exp or the like, which each platform rounds its own way: the same start gives the same end everywhere, bit for bit.

/// kg/m³.
const AIR: f32 = 1.2;
const G: f32 = 9.81;
/// How the air holds a plate: across it (falls a little as it stands squarer) and along it, both sides.
const ACROSS: f32 = 2.3;
const SQUARE: f32 = 1.0;
const ALONG: f32 = 0.035;
/// How stiff the cloth is on the slant (rad/s), and how stiff it bends, against what a cell's own weight asks: less, or a coarse grid would stand like a board.
const SLANT: f32 = 260.0;
const BEND: f32 = 0.6;
/// Numbers of a row of `run`.
pub const ROW: usize = 24;
pub const MOST: usize = 40;

/// Smooth chance: NOISE x NOISE places with three numbers each from -1 to 1.
const NOISE: usize = 32;
struct Noise(Vec<[f32; 3]>);
impl Noise {
    fn new() -> Self {
        let mut s = 0x9e37_79b9u32;
        let mut next = || {
            s ^= s << 13;
            s ^= s >> 17;
            s ^= s << 5;
            (s >> 8) as f32 / 8_388_607.5 - 1.0
        };
        Noise((0..NOISE * NOISE).map(|_| [next(), next(), next()]).collect())
    }
    #[inline]
    fn at(&self, u: f32, v: f32) -> [f32; 3] {
        let (a, b) = (u.floor(), v.floor());
        let (mut f, mut g) = (u - a, v - b);
        f = f * f * (3.0 - 2.0 * f);
        g = g * g * (3.0 - 2.0 * g);
        let m = NOISE - 1;
        let (i, j) = (a as i32 as usize & m, b as i32 as usize & m);
        let (i1, j1) = ((i + 1) & m, (j + 1) & m);
        let (p, q, r, s) = (&self.0[i + j * NOISE], &self.0[i1 + j * NOISE], &self.0[i + j1 * NOISE], &self.0[i1 + j1 * NOISE]);
        let mut o = [0.0; 3];
        for k in 0..3 {
            let (top, low) = (p[k] + (q[k] - p[k]) * f, r[k] + (s[k] - r[k]) * f);
            o[k] = top + (low - top) * g;
        }
        o
    }
}
/// A sine good to a thousandth, of turns.
fn wave(turns: f32) -> f32 {
    let t = turns - turns.floor();
    let x = if t < 0.5 { 4.0 * t - 1.0 } else { 3.0 - 4.0 * t }; // -1..1..-1
    let y = x * (2.0 - x.abs());
    y * (0.775 + 0.225 * y.abs())
}
type V3 = [f32; 3];
fn dot(a: V3, b: V3) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
fn cross(a: V3, b: V3) -> V3 {
    [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
fn add(a: V3, b: V3, k: f32) -> V3 {
    [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
}
fn unit(a: V3, or: V3) -> V3 {
    let l = dot(a, a);
    if !(l > 1e-12) {
        return or;
    }
    let k = 1.0 / l.sqrt();
    [a[0] * k, a[1] * k, a[2] * k]
}
/// `a` without what of it goes along the unit `n`.
fn flat(a: V3, n: V3) -> V3 {
    add(a, n, -dot(a, n))
}

#[derive(Clone)]
struct Pin {
    u: f32, // which point of the cloth, 0..1 from the hoist out and from the top down
    v: f32,
    at: V3, // where: out from the mast, up, across
}
/// A round solid, in the hoist's directions: from a to b, r thick.
#[derive(Clone)]
struct Solid {
    a: V3,
    b: V3,
    r: f32,
}
/// What a cloth is, whatever grid it is reckoned on.
#[derive(Clone)]
struct Cut {
    wide: f32,
    high: f32,
    tip: f32,            // how high its far end is, a share of the hoist (a pennant 0.05)
    free: Vec<[f32; 2]>, // another shape: fu x fv places (out, down) in metres
    fu: usize,
    fv: usize,
    kg: f32,      // kg/m²
    bend: f32,    // 1: a flag's cloth
    mast: f32,    // m, 0: no mast
    swivel: bool, // whether it turns round its mast
    sleeve: bool, // whether all of its hoist is held
    pins: Vec<Pin>,
    solids: Vec<Solid>,
}
impl Cut {
    fn rest(&self, u: f32, v: f32) -> [f32; 2] {
        if self.fu > 1 && self.fv > 1 {
            let (a, b) = (u * (self.fu - 1) as f32, v * (self.fv - 1) as f32);
            let (i, j) = ((a as usize).min(self.fu - 2), (b as usize).min(self.fv - 2));
            let (f, g) = (a - i as f32, b - j as f32);
            let p = |i: usize, j: usize| self.free[i * self.fv + j];
            let (p, q, r, s) = (p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1));
            return [0, 1].map(|k| (p[k] * (1.0 - f) + q[k] * f) * (1.0 - g) + (r[k] * (1.0 - f) + s[k] * f) * g);
        }
        let h = 1.0 + (self.tip - 1.0) * u;
        [u * self.wide, self.high * (0.5 + (v - 0.5) * h)]
    }
}

#[derive(Default)]
struct Points {
    x: Vec<f32>,
    y: Vec<f32>,
    z: Vec<f32>,
}
impl Points {
    fn of(n: usize) -> Self {
        Points { x: vec![0.0; n], y: vec![0.0; n], z: vec![0.0; n] }
    }
    fn get(&self, i: usize) -> V3 {
        [self.x[i], self.y[i], self.z[i]]
    }
    fn set(&mut self, i: usize, v: V3) {
        self.x[i] = v[0];
        self.y[i] = v[1];
        self.z[i] = v[2];
    }
}

struct Cloth {
    cut: Cut,
    nu: usize,
    nv: usize,
    m: usize, // points of a column: nv + 1. Column after column from the hoist out.
    at: Points,
    was: Points,
    v: Points,
    air: Points, // the wind at each point
    push: Points,
    w: Vec<f32>,     // 1 / weight, against a point in the middle; 0: held
    kilos: f32,      // the weight of a point in the middle with the air it takes along
    fall: f32,       // what of the weight pulls: the air it takes along does not
    size: f32,       // m, of a cell
    along: Vec<f32>, // rest lengths: to the column before
    slant: [Vec<f32>; 2],
    down: Vec<f32>,     // to the next in the column
    far: [Vec<f32>; 2], // bending: two columns back, two rows down
    area: [Vec<f32>; 2],
    held: Vec<(usize, V3)>,
    ropes: Vec<(usize, Vec<f32>)>, // long tethers: from a pin, how far each point may be
    up: V3,
    side: V3,
    drift: f32, // m, how far the wind has gone past it
    shed: f32,  // turns of the eddies behind the mast
    seed: f32,
    close: Vec<(u32, u32)>, // points of other folds that are near
    heads: Vec<u32>,
    next: Vec<u32>,
    wet: f32,
    turn: u32,
}

/// Draws points ja + k of one column and jb + k of another to their rest lengths. soft: 1 / (stiffness · step²), 0: as stiff as it gets. push: how much of that
/// it has when it is too short: a thread does not stand, and a coarse grid, which cannot fold, grows narrow instead.
#[inline(never)]
#[allow(clippy::too_many_arguments)]
fn link(p: &mut Points, w: &[f32], a: usize, b: usize, n: usize, rest: &[f32], soft: f32, push: f32) {
    let (xa, xb) = p.x.split_at_mut(b);
    let (ya, yb) = p.y.split_at_mut(b);
    let (za, zb) = p.z.split_at_mut(b);
    let (xa, ya, za) = (&mut xa[a..a + n], &mut ya[a..a + n], &mut za[a..a + n]);
    let (xb, yb, zb) = (&mut xb[..n], &mut yb[..n], &mut zb[..n]);
    let (wa, wb, rest) = (&w[a..a + n], &w[b..b + n], &rest[..n]);
    for k in 0..n {
        let (dx, dy, dz) = (xb[k] - xa[k], yb[k] - ya[k], zb[k] - za[k]);
        let d = (dx * dx + dy * dy + dz * dz + 1e-12).sqrt();
        let over = d - rest[k];
        let s = (over.max(0.0) + push * over.min(0.0)) / (d * (wa[k] + wb[k] + soft + 1e-6));
        let (i, j) = (s * wa[k], s * wb[k]);
        xa[k] += dx * i;
        ya[k] += dy * i;
        za[k] += dz * i;
        xb[k] -= dx * j;
        yb[k] -= dy * j;
        zb[k] -= dz * j;
    }
}
#[inline(always)]
fn pair(p: &mut Points, w: &[f32], a: usize, b: usize, rest: f32, soft: f32, only: f32) {
    let (dx, dy, dz) = (p.x[b] - p.x[a], p.y[b] - p.y[a], p.z[b] - p.z[a]);
    let d = (dx * dx + dy * dy + dz * dz + 1e-12).sqrt();
    let s = ((d - rest) / (d * (w[a] + w[b] + soft + 1e-6))).min(only);
    let (i, j) = (s * w[a], s * w[b]);
    p.x[a] += dx * i;
    p.y[a] += dy * i;
    p.z[a] += dz * i;
    p.x[b] -= dx * j;
    p.y[b] -= dy * j;
    p.z[b] -= dz * j;
}

/// Keeps all points off the mast. size: of a cell, 0: only off its skin.
#[allow(clippy::too_many_arguments)]
fn off(p: &mut Points, w: &[f32], m: usize, up: V3, side: V3, mast: f32, clear: f32, size: f32) {
    if mast <= 0.0 {
        return;
    }
    let mut skip = false;
    let least = if w.len() < 10 * m { (clear * clear).max(1.5 * size * size) } else { clear * clear };
    for q in 0..w.len() {
        if q >= 2 * m && q % m == 0 {
            // (Most of it is nowhere near.)
            let (x, y, z) = (&p.x[q..q + m], &p.y[q..q + m], &p.z[q..q + m]);
            let mut any = false;
            for k in 0..m {
                let a = x[k] * up[0] + y[k] * up[1] + z[k] * up[2];
                any |= x[k] * x[k] + y[k] * y[k] + z[k] * z[k] - a * a < least;
            }
            skip = !any;
        }
        if skip || w[q] == 0.0 {
            continue;
        }
        let at = p.get(q);
        let mut o = flat(at, up);
        let along = add(at, o, -1.0);
        let back = dot(o, side) - if q < 2 * m { 1.02 * mast } else { 0.0 };
        if back < 0.0 {
            // The hoist, the column after it and, on a coarse grid, what comes near stay on their own side, or the cloth between them would cut the mast.
            if q < 2 * m || w.len() < 10 * m && dot(o, o) < 1.5 * size * size {
                o = add(o, side, -back);
            }
        }
        let r = dot(o, o).sqrt();
        let need = if q < m {
            mast + 0.04 * size
        } else if size > 0.0 {
            clear.min(mast + (q / m) as f32 * size)
        } else {
            clear
        };
        if r < need {
            o = if r > 1e-5 { add([0.0; 3], o, need / r) } else { add([0.0; 3], side, need) };
        }
        p.set(q, add(along, o, 1.0));
    }
}
/// Brings the n points from b on to within their rest lengths of those from a on.
#[inline(never)]
fn draw(p: &mut Points, w: &[f32], a: usize, b: usize, n: usize, rest: &[f32]) {
    let (xa, xb) = p.x.split_at_mut(b);
    let (ya, yb) = p.y.split_at_mut(b);
    let (za, zb) = p.z.split_at_mut(b);
    let (xa, ya, za) = (&xa[a..a + n], &ya[a..a + n], &za[a..a + n]);
    let (xb, yb, zb) = (&mut xb[..n], &mut yb[..n], &mut zb[..n]);
    let (w, rest) = (&w[b..b + n], &rest[..n]);
    for k in 0..n {
        let (dx, dy, dz) = (xb[k] - xa[k], yb[k] - ya[k], zb[k] - za[k]);
        let d = (rest[k] * 1.005 / (dx * dx + dy * dy + dz * dz + 1e-12).sqrt()).min(1.0);
        let d = if w[k] > 0.0 { d } else { 1.0 };
        xb[k] = xa[k] + dx * d;
        yb[k] = ya[k] + dy * d;
        zb[k] = za[k] + dz * d;
    }
}
/// The threads down a column, every other one first: those of one kind share no point and are reckoned side by side.
#[inline(never)]
fn threads(p: &mut Points, w: &[f32], b: usize, nv: usize, rest: &[f32], push: f32) {
    const H: usize = MOST / 2 + 1;
    let n = nv + 1;
    let (x, y, z) = (&mut p.x[b..b + n], &mut p.y[b..b + n], &mut p.z[b..b + n]);
    let (w, rest) = (&w[b..b + n], &rest[..nv]);
    // [x, y, z, weight] of the even points and of the odd ones.
    let (mut e, mut o) = ([[0.0f32; H]; 4], [[0.0f32; H]; 4]);
    let (ne, no) = (n.div_ceil(2), n / 2);
    for (c, l) in [&*x, &*y, &*z, w].into_iter().enumerate() {
        for (k, q) in l.chunks(2).enumerate() {
            e[c][k] = q[0];
            if let Some(v) = q.get(1) {
                o[c][k] = *v;
            }
        }
    }
    let mut way = |first: usize, n: usize| {
        let mut r = [0.0f32; H];
        for (k, r) in r[..n].iter_mut().enumerate() {
            *r = rest[2 * k + first];
        }
        let ([ax, ay, az, aw], [bx, by, bz, bw]) = if first == 0 { (&mut e, &mut o) } else { (&mut o, &mut e) };
        let (ax, ay, az, aw) = (&mut ax[..n], &mut ay[..n], &mut az[..n], &aw[..n]);
        let (bx, by, bz, bw) = (&mut bx[first..first + n], &mut by[first..first + n], &mut bz[first..first + n], &bw[first..first + n]);
        for k in 0..n {
            let (dx, dy, dz) = (bx[k] - ax[k], by[k] - ay[k], bz[k] - az[k]);
            let d = (dx * dx + dy * dy + dz * dz + 1e-12).sqrt();
            let over = d - r[k];
            let s = (over.max(0.0) + push * over.min(0.0)) / (d * (aw[k] + bw[k] + 1e-6));
            let (i, j) = (s * aw[k], s * bw[k]);
            ax[k] += dx * i;
            ay[k] += dy * i;
            az[k] += dz * i;
            bx[k] -= dx * j;
            by[k] -= dy * j;
            bz[k] -= dz * j;
        }
    };
    way(0, no);
    way(1, ne - 1);
    for (c, l) in [x, y, z].into_iter().enumerate() {
        for (k, q) in l.chunks_mut(2).enumerate() {
            q[0] = e[c][k];
            if let Some(v) = q.get_mut(1) {
                *v = o[c][k];
            }
        }
    }
}
/// How stiff a column bends: each point is led towards where the two rows round it want it, all from the same places (it is soft, so that is enough).
#[inline(never)]
fn stiff(p: &mut Points, w: &[f32], b: usize, nv: usize, rest: &[f32], soft: f32) {
    let n = nv - 1;
    let (x, y, z) = (&mut p.x[b..b + n + 2], &mut p.y[b..b + n + 2], &mut p.z[b..b + n + 2]);
    let (w, rest) = (&w[b..b + n + 2], &rest[..n]);
    let (mut fx, mut fy, mut fz) = ([0.0f32; MOST], [0.0f32; MOST], [0.0f32; MOST]);
    {
        let (xa, xb, ya, yb, za, zb) = (&x[..n], &x[2..2 + n], &y[..n], &y[2..2 + n], &z[..n], &z[2..2 + n]);
        let (wa, wb) = (&w[..n], &w[2..2 + n]);
        let (fx, fy, fz) = (&mut fx[..n], &mut fy[..n], &mut fz[..n]);
        for k in 0..n {
            let (dx, dy, dz) = (xb[k] - xa[k], yb[k] - ya[k], zb[k] - za[k]);
            let d = (dx * dx + dy * dy + dz * dz + 1e-12).sqrt();
            let s = 0.5 * (d - rest[k]).min(0.0) / (d * (wa[k] + wb[k] + soft));
            fx[k] = dx * s;
            fy[k] = dy * s;
            fz[k] = dz * s;
        }
    }
    for (l, f) in [(x, &fx), (y, &fy), (z, &fz)] {
        for k in 0..n {
            l[k] += f[k] * w[k];
        }
        for k in 0..n {
            l[k + 2] -= f[k] * w[k + 2];
        }
    }
}

/// A square of space itself and half of those round it.
const NEAR: [(i32, i32, i32); 14] =
    [(0, 0, 0), (1, 0, 0), (-1, 1, 0), (0, 1, 0), (1, 1, 0), (-1, -1, 1), (0, -1, 1), (1, -1, 1), (-1, 0, 1), (0, 0, 1), (1, 0, 1), (-1, 1, 1), (0, 1, 1), (1, 1, 1)];

/// What a cloth is told in a picture.
struct Told {
    steps: usize,
    dt: f32,
    up: V3,
    side: V3,
    wind: V3,
    pull: V3,
    wet: f32,
    frost: f32,
    rough: f32,
}

impl Cloth {
    fn new(cut: Cut, nu: usize, nv: usize, seed: f32) -> Self {
        let (nu, nv) = (nu.clamp(2, MOST), nv.clamp(2, MOST));
        let m = nv + 1;
        let n = (nu + 1) * m;
        let rest: Vec<[f32; 2]> = (0..n).map(|i| cut.rest((i / m) as f32 / nu as f32, (i % m) as f32 / nv as f32)).collect();
        let gap = |a: usize, b: usize| {
            let (x, y) = (rest[b][0] - rest[a][0], rest[b][1] - rest[a][1]);
            (x * x + y * y).sqrt()
        };
        let mut c = Cloth {
            nu,
            nv,
            m,
            at: Points::of(n),
            was: Points::of(n),
            v: Points::of(n),
            air: Points::of(n),
            push: Points::of(n),
            w: vec![1.0; n],
            kilos: 1.0,
            fall: 1.0,
            size: 0.0,
            along: vec![0.0; n],
            slant: [vec![0.0; n], vec![0.0; n]],
            down: vec![0.0; n],
            far: [vec![0.0; n], vec![0.0; n]],
            area: [vec![0.0; n], vec![0.0; n]],
            held: vec![],
            ropes: vec![],
            up: [0.0, 1.0, 0.0],
            side: [1.0, 0.0, 0.0],
            drift: 0.0,
            shed: 0.0,
            seed,
            close: vec![],
            heads: vec![],
            next: vec![0; n],
            wet: -1.0,
            turn: 2,
            cut,
        };
        for i in 0..=nu {
            for j in 0..m {
                let p = i * m + j;
                if i > 0 {
                    c.along[p] = gap(p - m, p);
                    if j < nv {
                        c.slant[0][p] = gap(p - m, p + 1);
                        c.slant[1][p] = gap(p - m + 1, p);
                        // Two triangles of a cell: (a, p, a+1) and (p, p+1, a+1), a the point a column back.
                        let t = |a: usize, b: usize, d: usize| {
                            ((rest[b][0] - rest[a][0]) * (rest[d][1] - rest[a][1]) - (rest[b][1] - rest[a][1]) * (rest[d][0] - rest[a][0])).abs() * 0.5
                        };
                        c.area[0][p] = t(p - m, p, p - m + 1);
                        c.area[1][p] = t(p, p + 1, p - m + 1);
                    }
                }
                if i > 1 {
                    c.far[0][p] = gap(p - 2 * m, p);
                }
                if j < nv {
                    c.down[p] = gap(p, p + 1);
                }
                if j + 1 < nv {
                    c.far[1][p] = gap(p, p + 2);
                }
            }
        }
        // What is held, and the long tethers: no point may be farther from a pin than it is in the cloth itself.
        if c.cut.sleeve {
            let out = c.cut.mast + 0.004;
            c.cut.pins = (0..m).map(|j| Pin { u: 0.0, v: j as f32 / nv as f32, at: [out, -rest[j][1], 0.0] }).collect();
        }
        for q in &c.cut.pins {
            let p = (q.u * nu as f32 + 0.5) as usize * m + (q.v * nv as f32 + 0.5) as usize;
            if p < n && !c.held.iter().any(|h| h.0 == p) {
                c.held.push((p, q.at));
            }
        }
        let count = c.held.len();
        for (k, &(p, _)) in c.held.iter().enumerate() {
            if k == 0 || k + 1 == count || (count <= 4) {
                c.ropes.push((p, (0..n).map(|q| gap(p, q)).collect()));
            }
        }
        c.size = c.along[m + m / 2].max(c.down[0]).max(1e-3);
        c.weigh(0.0);
        c
    }
    /// The weight of each point: its share of the cloth's, with the rain in it and the air that goes along with it, which makes a big flag slow and a small one quick.
    fn weigh(&mut self, wet: f32) {
        let (m, n) = (self.m, self.w.len());
        let cloth = self.cut.kg * (1.0 + 0.6 * wet);
        let air = AIR * 0.1 * self.cut.high.min(self.cut.wide);
        let mut share = vec![0.0f32; n];
        for p in m..n {
            let (a, b) = (self.area[0][p] / 3.0, self.area[1][p] / 3.0);
            if p % m == self.nv {
                continue;
            }
            share[p - m] += a;
            share[p] += a + b;
            share[p - m + 1] += a + b;
            share[p + 1] += b;
        }
        let middle = share[(self.nu / 2) * m + self.nv / 2].max(1e-9);
        for p in 0..n {
            self.w[p] = (middle / share[p].max(middle * 0.05)).min(8.0);
        }
        for &(p, _) in &self.held {
            self.w[p] = 0.0;
        }
        self.kilos = middle * (cloth + air);
        self.fall = cloth / (cloth + air);
        self.wet = wet;
    }
    fn place(&self, q: V3, up: V3, side: V3) -> V3 {
        add(add(add([0.0; 3], side, q[0]), up, q[1]), cross(up, side), q[2])
    }
    /// Lays it out as it might hang in such a wind, so that it begins as cloth and not as a board.
    fn lay(&mut self, up: V3, side: V3, wind: V3) {
        self.up = unit(up, [0.0, 1.0, 0.0]);
        let to = if self.cut.swivel { flat(wind, self.up) } else { side };
        let or = unit(flat(side, self.up), unit(flat([1.0, 0.0, 0.0], self.up), unit(flat([0.0, 0.0, 1.0], self.up), [1.0, 0.0, 0.0])));
        self.side = unit(flat(unit(to, or), self.up), or);
        let speed = dot(wind, wind).sqrt();
        // How much it stands out and how much it hangs.
        let out = (speed / 6.0).clamp(0.12, 0.96);
        let low = (1.0 - out * out).max(0.0).sqrt();
        let across = cross(self.up, self.side);
        let (m, origin) = (self.m, self.held.first().map_or([0.0; 3], |h| h.1));
        for i in 0..=self.nu {
            for j in 0..m {
                let r = self.cut.rest(i as f32 / self.nu as f32, j as f32 / self.nv as f32);
                let fold = 0.16 * self.size.max(0.02) * wave(r[0] / (self.size * 6.0) + self.seed) * (i.min(4) as f32);
                let mut p = add([0.0; 3], self.side, origin[0] + r[0] * out);
                p = add(p, self.up, origin[1] - r[1]);
                p = add(p, [0.0, -1.0, 0.0], r[0] * low);
                self.at.set(i * m + j, add(p, across, fold));
            }
        }
        for v in [&mut self.v.x, &mut self.v.y, &mut self.v.z] {
            v.fill(0.0);
        }
        self.hold(self.up, self.side);
    }
    fn hold(&mut self, up: V3, side: V3) {
        for k in 0..self.held.len() {
            let (p, at) = self.held[k];
            let at = self.place(at, up, side);
            self.at.set(p, at);
        }
    }
    /// The same cloth on another grid, with the same shape and speed.
    fn regrid(&self, nu: usize, nv: usize) -> Self {
        let mut c = Cloth::new(self.cut.clone(), nu, nv, self.seed);
        for i in 0..=c.nu {
            for j in 0..c.m {
                let (a, b) = (i as f32 / c.nu as f32 * self.nu as f32, j as f32 / c.nv as f32 * self.nv as f32);
                let (i0, j0) = ((a as usize).min(self.nu - 1), (b as usize).min(self.nv - 1));
                let (f, g, q) = (a - i0 as f32, b - j0 as f32, i0 * self.m + j0);
                let mix = |p: &Points| {
                    let (p, q, r, s) = (p.get(q), p.get(q + self.m), p.get(q + 1), p.get(q + self.m + 1));
                    [0, 1, 2].map(|k| (p[k] * (1.0 - f) + q[k] * f) * (1.0 - g) + (r[k] * (1.0 - f) + s[k] * f) * g)
                };
                let p = i * c.m + j;
                c.at.set(p, mix(&self.at));
                c.v.set(p, mix(&self.v));
            }
        }
        c.up = self.up;
        c.side = self.side;
        c.drift = self.drift;
        c.shed = self.shed;
        c.weigh(self.wet.max(0.0));
        c
    }

    /// The wind at every point, once a picture: the given one, with the small turbulence that it carries along and the eddies the mast sheds to
    /// either side by turns. Without them a flag in an even wind would only stand there.
    fn blow(&mut self, noise: &Noise, t: &Told) {
        let given = dot(t.wind, t.wind).sqrt();
        // A harder wind than this only makes it shiver faster than a picture can show: the smaller the cloth's cells, the sooner.
        let most = 2.5 + 30.0 * self.size.sqrt();
        let speed = given / (1.0 + (given / most) * (given / most)).sqrt();
        let wind = if given > 0.0 { add([0.0; 3], t.wind, speed / given) } else { [0.0; 3] };
        let to = unit(t.wind, self.side);
        let across = unit(cross(self.up, to), cross(self.up, self.side));
        self.drift += speed * t.dt;
        let scale = 1.0 / (0.55 * self.cut.high.max(0.25 * self.cut.wide)).max(0.02);
        if self.drift * scale > 4096.0 * NOISE as f32 {
            self.drift -= 4096.0 * NOISE as f32 / scale;
        }
        let thick = self.cut.mast * 2.0;
        // Strouhal's number of a round post; above what a picture can show it is a shiver the eye does not miss.
        let often = if thick > 0.0 { (0.2 * speed / thick).min(8.0) } else { 0.0 };
        self.shed += often * t.dt;
        if self.shed > 4096.0 {
            self.shed -= 4096.0;
        }
        let eddy = if thick > 0.0 { 0.45 * speed * t.rough } else { 0.0 };
        let reach = 1.0 / (thick * 9.0 + 0.12 * self.cut.wide).max(0.05);
        let slow = if speed > 0.1 { often / (0.85 * speed) } else { 0.0 };
        let (large, small) = ((0.34 * speed + 0.05) * t.rough, (0.17 * speed + 0.02) * t.rough);
        let (m, nu, nv) = (self.m, self.nu, self.nv);
        let base = [0, 1, 2].map(|k| wind[k]);
        // Worked out at every other point; what lies between has the middle of its neighbours'.
        let fine = nu < 10;
        let list = |n: usize| (0..=n).filter(move |k| fine || k % 2 == 0 || *k == n);
        for i in list(nu) {
            for j in list(nv) {
                let p = i * m + j;
                let at = self.at.get(p);
                let (a, b, c) = (dot(at, to), dot(at, self.up), dot(at, across));
                let n = noise.at((a + 0.45 * b - self.drift) * scale + self.seed, b * scale * 0.45 + c * scale * 0.5 + self.seed * 7.0);
                let k = noise.at((a + 0.3 * b - self.drift) * scale * 2.7 + 11.3, b * scale * 1.3 - c * scale + self.seed * 3.0);
                let f = (a.max(0.0) * reach).min(1.0);
                let e = eddy * (1.0 - f) * (1.0 - f) * wave(self.shed - a * slow + 0.07 * n[2]);
                let side = n[0] * large + k[0] * small + e;
                let on = (n[1] * large + k[1] * small) * 0.6;
                let rise = (n[2] * large + k[2] * small) * 0.5;
                self.air.set(p, add(add(add(base, across, side), to, on), self.up, rise));
            }
        }
        if !fine {
            for l in [&mut self.air.x, &mut self.air.y, &mut self.air.z] {
                for i in list(nu) {
                    for j in (1..nv).step_by(2) {
                        l[i * m + j] = 0.5 * (l[i * m + j - 1] + l[i * m + j + 1]);
                    }
                }
                for i in (1..nu).step_by(2) {
                    for j in 0..m {
                        l[i * m + j] = 0.5 * (l[(i - 1) * m + j] + l[(i + 1) * m + j]);
                    }
                }
            }
        }
    }
    /// What the air does to every triangle in a step: it meets it with the speed it has against the cloth itself, presses across and drags along. Worked
    /// out as if at the end of the step, so no wind, however hard, can throw it about.
    fn press(&mut self, h: f32) {
        let (m, nv) = (self.m, self.nv);
        let each = self.kilos / (self.area[0][(self.nu / 2) * m + nv / 2].max(1e-9) * 2.0); // kg/m² with the air it takes along
        let rate = 0.5 * AIR * h / each;
        // A triangle gives its push to its three corners, a third each. In a cell's measure that is 1/6 of a point's weight.
        let all = 2.0 * self.area[0][(self.nu / 2) * m + nv / 2].max(1e-9);
        let (p, v, air, f) = (&self.at, &self.v, &self.air, &mut self.push);
        f.x.fill(0.0);
        f.y.fill(0.0);
        f.z.fill(0.0);
        let mut got = [[[0.0f32; MOST]; 3]; 2];
        for i in 1..=self.nu {
            let (a, b) = ((i - 1) * m, i * m);
            for (t, got) in got.iter_mut().enumerate() {
                // (a, b, a+1) or (b, b+1, a+1)
                let (q, r, s) = if t == 0 { (a, b, a + 1) } else { (b, b + 1, a + 1) };
                let (px, py, pz) = (
                    (&p.x[q..q + nv], &p.x[r..r + nv], &p.x[s..s + nv]),
                    (&p.y[q..q + nv], &p.y[r..r + nv], &p.y[s..s + nv]),
                    (&p.z[q..q + nv], &p.z[r..r + nv], &p.z[s..s + nv]),
                );
                let (vx, vy, vz) = (
                    (&v.x[q..q + nv], &v.x[r..r + nv], &v.x[s..s + nv]),
                    (&v.y[q..q + nv], &v.y[r..r + nv], &v.y[s..s + nv]),
                    (&v.z[q..q + nv], &v.z[r..r + nv], &v.z[s..s + nv]),
                );
                let (ax, ay, az) = (
                    (&air.x[q..q + nv], &air.x[r..r + nv], &air.x[s..s + nv]),
                    (&air.y[q..q + nv], &air.y[r..r + nv], &air.y[s..s + nv]),
                    (&air.z[q..q + nv], &air.z[r..r + nv], &air.z[s..s + nv]),
                );
                let area = &self.area[t][b..b + nv];
                let [gx, gy, gz] = got;
                let (gx, gy, gz) = (&mut gx[..nv], &mut gy[..nv], &mut gz[..nv]);
                const T: f32 = 1.0 / 3.0;
                for j in 0..nv {
                    let (ex, ey, ez) = (px.1[j] - px.0[j], py.1[j] - py.0[j], pz.1[j] - pz.0[j]);
                    let (fx, fy, fz) = (px.2[j] - px.0[j], py.2[j] - py.0[j], pz.2[j] - pz.0[j]);
                    let (nx, ny, nz) = (ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx);
                    let k = 1.0 / (nx * nx + ny * ny + nz * nz + 1e-18).sqrt();
                    let (nx, ny, nz) = (nx * k, ny * k, nz * k);
                    let ux = (ax.0[j] + ax.1[j] + ax.2[j] - vx.0[j] - vx.1[j] - vx.2[j]) * T;
                    let uy = (ay.0[j] + ay.1[j] + ay.2[j] - vy.0[j] - vy.1[j] - vy.2[j]) * T;
                    let uz = (az.0[j] + az.1[j] + az.2[j] - vz.0[j] - vz.1[j] - vz.2[j]) * T;
                    let speed = (ux * ux + uy * uy + uz * uz + 1e-12).sqrt();
                    let un = ux * nx + uy * ny + uz * nz;
                    let (on, by) = (rate * (ACROSS * speed - SQUARE * un.abs()), rate * ALONG * speed);
                    let share = area[j] / all;
                    // (by acts on all of it, on by what is across)
                    let (by, on) = (by / (1.0 + by) * share, (on / (1.0 + on) - by / (1.0 + by)) * un * share);
                    gx[j] = ux * by + nx * on;
                    gy[j] = uy * by + ny * on;
                    gz[j] = uz * by + nz * on;
                }
            }
            for (t, got) in got.iter().enumerate() {
                let list = if t == 0 { [a, b, a + 1] } else { [b, b + 1, a + 1] };
                for o in list {
                    for (to, from) in [(&mut f.x, &got[0]), (&mut f.y, &got[1]), (&mut f.z, &got[2])] {
                        for (q, g) in to[o..o + nv].iter_mut().zip(&from[..nv]) {
                            *q += *g;
                        }
                    }
                }
            }
        }
        // (Each of the six triangles round a point in the middle brings a third of its own half cell: together one point's weight.)
        for (v, f) in [(&mut self.v.x, &self.push.x), (&mut self.v.y, &self.push.y), (&mut self.v.z, &self.push.z)] {
            for ((v, f), w) in v.iter_mut().zip(f).zip(&self.w) {
                *v += *f * *w * (1.0 / 3.0) * 1.0;
            }
        }
    }
    /// Points of other folds that are near now: looked for once a picture.
    fn neighbours(&mut self, d: f32) {
        self.close.clear();
        const HEADS: usize = 4096;
        self.heads.clear();
        self.heads.resize(HEADS, u32::MAX);
        let k = 1.0 / d;
        let key = |a: i32, b: i32, c: i32| (a.wrapping_add(b.wrapping_mul(37)).wrapping_add(c.wrapping_mul(149)) as u32 as usize) & (HEADS - 1);
        let (m, n) = (self.m as i32, self.at.x.len());
        let square = |p: V3| ((p[0] * k).floor() as i32, (p[1] * k).floor() as i32, (p[2] * k).floor() as i32);
        for p in 0..n {
            let (a, b, c) = square(self.at.get(p));
            let at = key(a, b, c);
            self.next[p] = self.heads[at];
            self.heads[at] = p as u32;
        }
        for p in 0..n {
            let at = self.at.get(p);
            let (a, b, c) = square(at);
            // Its own square and half of those round it: each two meet once.
            for o in 0..14 {
                let mut q = self.heads[key(a + NEAR[o].0, b + NEAR[o].1, c + NEAR[o].2)];
                while q != u32::MAX {
                    let i = q as usize;
                    q = self.next[i];
                    let (u, v) = ((p as i32 / m - i as i32 / m).abs(), (p as i32 % m - i as i32 % m).abs());
                    if u.max(v) < 2 || o == 0 && i >= p {
                        continue;
                    }
                    let other = self.at.get(i);
                    let gap = add(at, other, -1.0);
                    if dot(gap, gap) < d * d && square(other) == (a + NEAR[o].0, b + NEAR[o].1, c + NEAR[o].2) && self.close.len() < 1200 {
                        self.close.push((i as u32, p as u32));
                    }
                }
            }
        }
    }

    fn step(&mut self, noise: &Noise, t: &Told) {
        if (t.wet - self.wet).abs() > 0.05 {
            self.weigh(t.wet);
        }
        let (m, nv, n) = (self.m, self.nv, self.at.x.len());
        let up = unit(t.up, self.up);
        // A mast that turned at once by a lot (a car put elsewhere) takes its cloth along as it is, or it would go through it.
        let tip = add(up, self.up, -1.0);
        let far = 0.5 * self.cut.mast + 0.25 * self.size;
        let given = if self.cut.swivel { self.side } else { t.side };
        let side = unit(flat(given, up), unit(flat(self.side, up), unit(flat([1.0, 0.0, 0.0], up), [0.0, 0.0, 1.0])));
        if dot(tip, tip).sqrt() * self.cut.high > far || dot(side, self.side) < 0.8 {
            let (from, to) = ([self.side, self.up, cross(self.up, self.side)], [side, up, cross(up, side)]);
            for l in [&mut self.at, &mut self.v] {
                for p in 0..n {
                    let q = l.get(p);
                    let (a, b, c) = (dot(q, from[0]), dot(q, from[1]), dot(q, from[2]));
                    l.set(p, add(add(add([0.0; 3], to[0], a), to[1], b), to[2], c));
                }
            }
            self.up = up;
            self.side = side;
        }
        let (up0, mut side0) = (self.up, self.side);
        self.blow(noise, t);
        let mut side = side;
        if self.cut.swivel {
            // The first third of the cloth draws the hoist round the mast to where it pulls.
            let (to, mut mean) = (m * (1 + self.nu / 3), [0.0; 3]);
            for p in m..to {
                mean = add(mean, self.at.get(p), 1.0);
            }
            let mean = flat(mean, up);
            // How far that part stands out, a share of its length: what hangs straight down pulls nowhere.
            let out = dot(mean, mean).sqrt() / (to - m) as f32 / (0.5 * (1 + self.nu / 3) as f32 * self.along[m + m / 2]);
            let mean = unit(mean, side);
            // (A ring rubs: in a calm it stays where it is as long as the cloth does not hang well round the corner, or a flag that hangs to one side would creep round and round.)
            let blows = dot(t.wind, t.wind).sqrt();
            let to = dot(mean, side);
            let k = if to < 0.3 {
                (3.0 * t.dt).min(0.1)
            } else if to < 0.86 + 0.014 * blows.min(10.0) {
                (4.0 * t.dt).min(0.12) * ((blows - 0.3) / 2.5).clamp(0.0, 1.0) * (2.5 * out - 0.5).clamp(0.0, 1.0)
            } else {
                0.0
            };
            let turn = if dot(mean, side) < -0.95 { add(mean, cross(up, side), 0.5) } else { mean };
            side = unit(flat(add(side, turn, k), up), side);
            side0 = unit(flat(side0, up), side);
        }
        let h = t.dt / t.steps as f32;
        let soft = |stiff: f32| 1.0 / (h * h * stiff * stiff);
        let (slant, bend) = (soft(SLANT), soft(BEND * (self.nu as f32 / 24.0) * (G / self.size).sqrt() * self.cut.bend * (1.0 + 5.0 * t.frost) * (1.0 - 0.3 * t.wet)));
        let fall = [t.pull[0], t.pull[1] - G * self.fall, t.pull[2]];
        let speed = dot(t.wind, t.wind).sqrt();
        let most = 15.0 + 2.5 * speed;
        let keep = 1.0 / (1.0 + (0.2 + 1.2 / (1.0 + speed)) * h);
        let thick = if self.nu < 20 { 0.18 } else { 0.32 } * self.size;
        let folds = self.nu >= 10 && self.cut.pins.len() < 40;
        self.turn = (self.turn + 1) % 3;
        if !folds {
            self.close.clear();
        } else if self.turn == 0 {
            self.neighbours(thick * 1.6);
        }
        let push = if self.nu < 10 {
            0.0
        } else if self.nu < 20 {
            0.1
        } else {
            0.4
        };
        let mast = self.cut.mast;
        // The chord between two points beside each other may not cut the mast either.
        let clear = (mast * mast + 0.25 * self.size * self.size).sqrt() + 0.07 * self.size;
        for s in 1..=t.steps {
            let f = s as f32 / t.steps as f32;
            let (up, side) = (unit(add(add([0.0; 3], up0, 1.0 - f), up, f), up), unit(add(add([0.0; 3], side0, 1.0 - f), side, f), side));
            self.press(h);
            for (l, (v, g)) in [(&mut self.at.x, &mut self.was.x), (&mut self.at.y, &mut self.was.y), (&mut self.at.z, &mut self.was.z)].into_iter().zip([
                (&mut self.v.x, fall[0]),
                (&mut self.v.y, fall[1]),
                (&mut self.v.z, fall[2]),
            ]) {
                let (x, was) = l;
                was.copy_from_slice(x);
                for (x, v) in x.iter_mut().zip(v.iter_mut()) {
                    *v = ((*v + g * h) * keep).clamp(-most, most);
                    *x += *v * h;
                }
            }
            self.hold(up, side);
            let (p, w) = (&mut self.at, &self.w[..]);
            for i in 0..=self.nu {
                let b = i * m;
                if i > 0 {
                    let a = b - m;
                    link(p, w, a, b + 1, nv, &self.slant[0][b..], slant, push);
                    link(p, w, a + 1, b, nv, &self.slant[1][b..], slant, push);
                    if i > 1 {
                        link(p, w, a - m, b, m, &self.far[0][b..], bend, 1.0);
                    }
                    link(p, w, a, b, m, &self.along[b..], 0.0, push);
                }
                stiff(p, w, b, nv, &self.far[1][b..], bend);
                threads(p, w, b, nv, &self.down[b..], push);
            }
            // The rope or tape in the hoist lets it bow a little between its two corners and no more.
            if let (Some(&(a, _)), Some(&(b, _)), 3..) = (self.held.first(), self.held.last(), m) {
                if a < b && b < m {
                    let (from, to) = (p.get(a), p.get(b));
                    for q in a + 1..b {
                        if w[q] > 0.0 {
                            let f = (q - a) as f32 / (b - a) as f32;
                            let on = add(add([0.0; 3], from, 1.0 - f), to, f);
                            let o = add(p.get(q), on, -1.0);
                            let (r, most) = (dot(o, o).sqrt(), 0.08 * self.cut.high * f * (1.0 - f));
                            if r > most {
                                p.set(q, add(on, o, most / r));
                            }
                        }
                    }
                }
            }
            // The threads once more, from the end back to the hoist: what the first way left over goes back to where it is held.
            for i in (0..=self.nu).rev() {
                let b = i * m;
                threads(p, w, b, nv, &self.down[b..], push);
                if i > 0 {
                    link(p, w, b - m, b, m, &self.along[b..], 0.0, push);
                }
            }
            // Folds that touch are held apart. It gives them no speed and takes what they have against each other, or a hanging flag would never lie still.
            for &(a, b) in &self.close {
                let (a, b) = (a as usize, b as usize);
                let gap = add(p.get(b), p.get(a), -1.0);
                let d = dot(gap, gap);
                if d >= thick * thick || w[a] + w[b] == 0.0 {
                    continue;
                }
                let d = (d + 1e-12).sqrt();
                let s = 0.12 * (d - thick) / (d * (w[a] + w[b]));
                let go = add(add(p.get(b), self.was.get(b), -1.0), add(p.get(a), self.was.get(a), -1.0), -1.0);
                for (q, k) in [(a, w[a]), (b, -w[b])] {
                    let to = gap.map(|g| g * s * k);
                    p.set(q, add(p.get(q), to, 1.0));
                    self.was.set(q, add(add(self.was.get(q), to, 1.0), go, -1.0 * k / (w[a] + w[b])));
                }
            }
            off(p, w, m, up, side, mast, clear, self.size);
            for c in &self.cut.solids {
                let across = cross(up, side);
                let to = |q: V3| add(add(add([0.0; 3], side, q[0]), up, q[1]), across, q[2]);
                let (a, b) = (to(c.a), to(c.b));
                let ab = add(b, a, -1.0);
                let long = dot(ab, ab).max(1e-9);
                for q in 0..n {
                    if w[q] == 0.0 {
                        continue;
                    }
                    let at = p.get(q);
                    let near = add(a, ab, (dot(add(at, a, -1.0), ab) / long).clamp(0.0, 1.0));
                    let o = add(at, near, -1.0);
                    let r = dot(o, o).sqrt();
                    if r < c.r {
                        p.set(q, add(near, unit(o, up), c.r));
                    }
                }
            }
            for (o, far) in &self.ropes {
                let [ox, oy, oz] = p.get(*o);
                for (((x, y), z), l) in p.x.iter_mut().zip(p.y.iter_mut()).zip(p.z.iter_mut()).zip(far) {
                    let (dx, dy, dz) = (*x - ox, *y - oy, *z - oz);
                    let k = (*l / (dx * dx + dy * dy + dz * dz + 1e-12).sqrt()).min(1.0);
                    *x = ox + dx * k;
                    *y = oy + dy * k;
                    *z = oz + dz * k;
                }
            }
            let back = 1.0 / h;
            for (v, (x, was)) in
                [&mut self.v.x, &mut self.v.y, &mut self.v.z].into_iter().zip([(&self.at.x, &self.was.x), (&self.at.y, &self.was.y), (&self.at.z, &self.was.z)])
            {
                for ((v, x), was) in v.iter_mut().zip(x).zip(was) {
                    *v = (*x - *was) * back;
                }
            }
        }
        self.up = up;
        self.side = side;
        self.taut();
        off(&mut self.at, &self.w, m, up, side, mast, clear, self.size);
        self.taut();
        off(&mut self.at, &self.w, m, up, side, mast, clear, 0.0);
        // Nothing has ever made it fail; should something, it hangs anew rather than vanish for good.
        let sum: f32 = self.at.x.iter().chain(&self.at.y).chain(&self.at.z).sum();
        if !sum.is_finite() {
            let wind = if t.wind.iter().all(|v| v.is_finite()) { t.wind } else { [0.0; 3] };
            self.lay([0.0, 1.0, 0.0], side, wind);
        }
    }
    /// What is still too long after the steps is drawn in towards the hoist, without giving it any speed: no flag is of rubber.
    fn taut(&mut self) {
        let (m, nv) = (self.m, self.nv);
        let (p, w) = (&mut self.at, &self.w[..]);
        for turn in 0..8 {
            let mut long = false;
            for i in 0..=self.nu {
                let b = i * m;
                if i > 0 {
                    draw(p, w, b - m, b, m, &self.along[b..]);
                }
                for k in 0..nv {
                    let q = b + if turn % 2 == 0 { k } else { nv - 1 - k };
                    let (dx, dy, dz) = (p.x[q + 1] - p.x[q], p.y[q + 1] - p.y[q], p.z[q + 1] - p.z[q]);
                    let over = dx * dx + dy * dy + dz * dz;
                    if over > self.down[q] * self.down[q] * 1.01 {
                        long |= over > self.down[q] * self.down[q] * 1.045;
                        pair(p, w, q, q + 1, self.down[q], 0.0, f32::MAX);
                    }
                }
            }
            if !long {
                break;
            }
        }
    }
    /// Places and normals of the points, for the picture.
    fn write(&self, from: V3, out: &mut [f32], normals: &mut [f32], f: &mut Points) {
        let (m, nv, n) = (self.m, self.nv, self.at.x.len());
        for l in [&mut f.x, &mut f.y, &mut f.z] {
            l.clear();
            l.resize(n, 0.0);
        }
        let p = &self.at;
        for i in 1..=self.nu {
            let (a, b) = ((i - 1) * m, i * m);
            for j in 0..nv {
                // Both triangles of a cell by its two slants: (b+1 - a) x (a+1 - b).
                let (q, r, s, t) = (a + j, b + j, a + j + 1, b + j + 1);
                let (ex, ey, ez) = (p.x[t] - p.x[q], p.y[t] - p.y[q], p.z[t] - p.z[q]);
                let (gx, gy, gz) = (p.x[s] - p.x[r], p.y[s] - p.y[r], p.z[s] - p.z[r]);
                let g = [ey * gz - ez * gy, ez * gx - ex * gz, ex * gy - ey * gx];
                for o in [q, r, s, t] {
                    f.x[o] += g[0];
                    f.y[o] += g[1];
                    f.z[o] += g[2];
                }
            }
        }
        for i in 0..n {
            out[i * 3] = from[0] + p.x[i];
            out[i * 3 + 1] = from[1] + p.y[i];
            out[i * 3 + 2] = from[2] + p.z[i];
            // The front is the side one sees with the mast on the left.
            let k = -1.0 / (f.x[i] * f.x[i] + f.y[i] * f.y[i] + f.z[i] * f.z[i] + 1e-20).sqrt();
            normals[i * 3] = f.x[i] * k;
            normals[i * 3 + 1] = f.y[i] * k;
            normals[i * 3 + 2] = f.z[i] * k;
        }
    }
    /// How it is, for the tests: 0 how much its threads are stretched at most, 1 how far the nearest point is off the mast's skin, 2 its greatest speed,
    /// 3 1 when all of it is finite, 4 how far out its end is, 5 how low its end is, 6 how wide the folds are across (a share of its length), 7 points of other folds nearer than a fifth of a cell.
    fn tell(&self, what: u32) -> f64 {
        let (m, n) = (self.m, self.at.x.len());
        let gap = |a: usize, b: usize| {
            let d = add(self.at.get(a), self.at.get(b), -1.0);
            dot(d, d).sqrt()
        };
        let end = self.at.get(self.nu * m + self.nv / 2);
        (match what {
            0 => {
                let mut most = 0.0f32;
                for p in 0..n {
                    if p >= m {
                        most = most.max(gap(p - m, p) / self.along[p] - 1.0);
                    }
                    if p % m < self.nv && self.down[p] > 0.2 * self.size {
                        most = most.max(gap(p, p + 1) / self.down[p] - 1.0);
                    }
                }
                most
            }
            1 => {
                // Also along the threads between two points, where the cloth itself is.
                let off = |v: V3| {
                    let o = flat(v, self.up);
                    dot(o, o).sqrt()
                };
                let mut least = f32::MAX;
                for p in 0..n {
                    least = least.min(off(self.at.get(p)));
                    for q in [p + m, p + 1] {
                        if q < n && (q == p + m || p % m < self.nv) {
                            for k in 1..8 {
                                least = least.min(off(add(self.at.get(p), add(self.at.get(q), self.at.get(p), -1.0), k as f32 / 8.0)));
                            }
                        }
                    }
                }
                least - self.cut.mast
            }
            2 => (0..n).map(|p| dot(self.v.get(p), self.v.get(p))).fold(0.0, f32::max).sqrt(),
            3 => {
                let s: f32 = self.at.x.iter().chain(&self.at.y).chain(&self.at.z).chain(&self.v.x).chain(&self.v.y).chain(&self.v.z).sum();
                s.is_finite() as u32 as f32
            }
            4 => dot(end, self.side),
            5 => -dot(end, self.up),
            6 => {
                let across = cross(self.up, self.side);
                let (a, b) = (0..n).map(|p| dot(self.at.get(p), across)).fold((f32::MAX, f32::MIN), |(a, b), v| (a.min(v), b.max(v)));
                (b - a) / self.cut.wide
            }
            _ => {
                let mut k = 0;
                for a in 0..n {
                    for b in a + 1..n {
                        let (i, j) = ((a / m).abs_diff(b / m), (a % m).abs_diff(b % m));
                        if i.max(j) > 1 && gap(a, b) < 0.2 * self.size {
                            k += 1;
                        }
                    }
                }
                k as f32
            }
        }) as f64
    }
}

/// All cloths of a page.
pub struct Loom {
    pub io: Vec<f32>,
    pub out: Vec<f32>, // places of all points, then normals of all points
    cloths: Vec<Option<Cloth>>,
    noise: Noise,
    room: Points,
}
impl Default for Loom {
    fn default() -> Self {
        Loom { io: vec![], out: vec![], cloths: vec![], noise: Noise::new(), room: Points::default() }
    }
}
impl Loom {
    /// 0 a new cloth: [grid out, grid down, width, height, far end's share, kg/m², stiffness, mast's radius, 1 turns | 2 sleeve, seed, pins, solids, fu, fv,
    ///   then u v out up across of each pin, a x3 b x3 r of each solid, out and down of each place of a free shape] -> its number or -1
    /// 1 away with it: [number]; 2 another grid: [number, out, down]; 3 how it is: [number, what] (tell); 4 lay it out: [number, up x3, side x3, wind x3].
    pub fn order(&mut self, what: u32, n: usize) -> f64 {
        let io = std::mem::take(&mut self.io);
        let r = if n <= io.len() { self.answer(what, &io[..n]) } else { None };
        self.io = io;
        r.unwrap_or(-1.0)
    }
    fn answer(&mut self, what: u32, v: &[f32]) -> Option<f64> {
        if what == 0 {
            if v.len() < 14 || !v.iter().all(|x| x.is_finite()) {
                return None;
            }
            let (pins, solids, fu, fv) = (v[10] as usize, v[11] as usize, v[12] as usize, v[13] as usize);
            let (a, b) = (14 + pins * 5, 14 + pins * 5 + solids * 7);
            if pins > 64 || solids > 16 || fu > 64 || fv > 64 || v.len() < b + fu * fv * 2 || !(v[2] > 0.0 && v[3] > 0.0 && v[5] > 0.0) {
                return None;
            }
            let bits = v[8] as u32;
            let cut = Cut {
                wide: v[2],
                high: v[3],
                tip: v[4].clamp(0.03, 1.0),
                free: v[b..b + fu * fv * 2].chunks(2).map(|q| [q[0], q[1]]).collect(),
                fu,
                fv,
                kg: v[5],
                bend: v[6].max(0.01),
                mast: v[7].max(0.0),
                swivel: bits & 1 != 0,
                sleeve: bits & 2 != 0,
                pins: v[14..a].chunks(5).map(|q| Pin { u: q[0].clamp(0.0, 1.0), v: q[1].clamp(0.0, 1.0), at: [q[2], q[3], q[4]] }).collect(),
                solids: v[a..b].chunks(7).map(|q| Solid { a: [q[0], q[1], q[2]], b: [q[3], q[4], q[5]], r: q[6] }).collect(),
            };
            let mut c = Cloth::new(cut, v[0] as usize, v[1] as usize, v[9]);
            c.lay([0.0, 1.0, 0.0], [1.0, 0.0, 0.0], [0.0; 3]);
            let i = self.cloths.iter().position(|c| c.is_none()).unwrap_or(self.cloths.len());
            if i == self.cloths.len() {
                self.cloths.push(None);
            }
            self.cloths[i] = Some(c);
            return Some(i as f64);
        }
        let i = *v.first()? as usize;
        let slot = self.cloths.get_mut(i)?;
        let c = slot.as_mut()?;
        match (what, v.len()) {
            (1, _) => *slot = None,
            (2, 3) => {
                let (a, b) = ((v[1] as usize).clamp(2, MOST), (v[2] as usize).clamp(2, MOST));
                if (a, b) != (c.nu, c.nv) {
                    *slot = Some(c.regrid(a, b));
                }
            }
            (3, 2) => return Some(c.tell(v[1] as u32)),
            (4, 10) => c.lay([v[1], v[2], v[3]], [v[4], v[5], v[6]], [v[7], v[8], v[9]]),
            _ => return None,
        }
        Some(0.0)
    }
    /// One picture, `dt` seconds of it: rows of ROW numbers in `io`: number, steps (0: only written down), place x3 of its hoist in the picture, up x3 (the mast),
    /// side x3 (where it stands out, for one that does not turn), wind x3 against its carrier, pull x3 (of a carrier that brakes), wet, frost, roughness of
    /// the wind, where its points go (-1 nowhere), its own seconds (0: dt; one that is stepped every other picture). Answers how many points `out` has room for now: places first, normals after them.
    pub fn run(&mut self, rows: usize, points: usize, dt: f32) -> usize {
        if self.out.len() < points * 6 {
            self.out.resize(points * 6, 0.0);
        }
        let all = self.out.len() / 6;
        let dt = if dt > 0.0 { dt.min(0.05) } else { 0.0 };
        let io = std::mem::take(&mut self.io);
        for r in io.chunks_exact(ROW).take(rows) {
            let Some(Some(c)) = self.cloths.get_mut(r[0] as usize) else {
                continue;
            };
            let steps = (r[1] as usize).min(24);
            let dt = if r[21] > 0.0 { r[21].min(0.05) } else { dt };
            if steps > 0 && dt > 0.0 && r[5..20].iter().all(|v| v.is_finite()) {
                // A pull or a wind beyond all there is comes from a thing that was put elsewhere.
                let calm = |v: &[f32], most: f32| {
                    let v = [v[0], v[1], v[2]];
                    let l = dot(v, v).sqrt();
                    if l > most {
                        add([0.0; 3], v, most / l)
                    } else {
                        v
                    }
                };
                let t = Told {
                    steps,
                    dt,
                    up: [r[5], r[6], r[7]],
                    side: [r[8], r[9], r[10]],
                    wind: calm(&r[11..14], 90.0),
                    pull: calm(&r[14..17], 25.0),
                    wet: r[17].clamp(0.0, 1.0),
                    frost: r[18].clamp(0.0, 1.0),
                    rough: r[19].clamp(0.0, 3.0),
                };
                c.step(&self.noise, &t);
            }
            let n = c.at.x.len();
            if r[20] >= 0.0 && r[20] as usize + n <= all {
                let at = r[20] as usize * 3;
                let (a, b) = self.out.split_at_mut(all * 3);
                c.write([r[2], r[3], r[4]], &mut a[at..at + n * 3], &mut b[at..at + n * 3], &mut self.room);
            }
        }
        self.io = io;
        all
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn hang(l: &mut Loom, grid: (f32, f32), size: (f32, f32), mast: f32, kg: f32, bits: f32) -> f32 {
        let pins = [[0.0, 0.0, mast + 0.03, 0.0, 0.0], [0.0, 1.0, mast + 0.03, -size.1, 0.0]];
        l.io = vec![grid.0, grid.1, size.0, size.1, 1.0, kg, 1.0, mast, bits, 0.37, 2.0, 0.0, 0.0, 0.0];
        l.io.extend(pins.iter().flatten());
        let n = l.io.len();
        l.order(0, n) as f32
    }
    fn go(l: &mut Loom, id: f32, steps: f32, seconds: f32, wind: V3, up: V3, each: &mut dyn FnMut(&mut Loom, f32)) {
        let n = (seconds * 60.0) as usize;
        for k in 0..n {
            l.io = vec![id, steps, 0.0, 0.0, 0.0, up[0], up[1], up[2], 1.0, 0.0, 0.0, wind[0], wind[1], wind[2], 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, -1.0, 0.0, 0.0, 0.0];
            l.run(1, 0, 1.0 / 60.0);
            each(l, k as f32 / 60.0);
        }
    }
    fn ask(l: &mut Loom, id: f32, what: f32) -> f64 {
        l.io = vec![id, what];
        l.order(3, 2)
    }
    const KINDS: [((f32, f32), (f32, f32), f32, f32, f32, f32); 4] = [
        ((24.0, 16.0), (7.7, 4.9), 0.13, 0.16, 1.0, 5.0),
        ((12.0, 8.0), (1.6, 1.0), 0.05, 0.12, 1.0, 5.0),
        ((6.0, 4.0), (1.6, 1.0), 0.05, 0.12, 1.0, 4.0),
        ((12.0, 8.0), (0.3, 0.2), 0.009, 0.09, 3.0, 5.0),
    ];
    #[test]
    fn it_holds_in_every_wind() {
        let mut bad = vec![];
        for (grid, size, mast, kg, bits, steps) in KINDS {
            for speed in [0.0, 1.0, 3.0, 6.0, 12.0, 25.0, 55.0] {
                let mut l = Loom::default();
                let id = hang(&mut l, grid, size, mast, kg, bits);
                let (mut long, mut near, mut wide) = (0.0f64, f64::MAX, 0.0f64);
                let (mut out, mut low, mut k, mut folds) = (0.0, 0.0, 0.0, 0.0f64);
                go(&mut l, id, steps, 10.0, [speed * 0.8, 0.0, speed * 0.6], [0.0, 1.0, 0.0], &mut |l, t| {
                    if t > 1.0 {
                        long = long.max(ask(l, id, 0.0));
                        near = near.min(ask(l, id, 1.0));
                        wide = wide.max(ask(l, id, 6.0));
                        folds = folds.max(ask(l, id, 7.0));
                        out += ask(l, id, 4.0);
                        low += ask(l, id, 5.0);
                        k += 1.0;
                    }
                });
                println!(
                    "{grid:?} {size:?} {speed:>4} m/s: stretch {long:.3} off the mast {near:.3} out {:.2} low {:.2} wide {wide:.2} speed {:.2} touching {folds}",
                    out / k / size.0 as f64,
                    (low / k - size.1 as f64 / 2.0) / size.0 as f64,
                    ask(&mut l, id, 2.0)
                );
                if ask(&mut l, id, 3.0) != 1.0 || long >= 0.03 || near < -0.002 {
                    bad.push((size, speed, long, near));
                }
            }
        }
        assert!(bad.is_empty(), "{bad:?}");
    }
    #[test]
    fn it_comes_to_rest_in_a_calm() {
        let mut bad = 0;
        for (grid, size, mast, kg, bits, steps) in KINDS {
            let mut l = Loom::default();
            let id = hang(&mut l, grid, size, mast, kg, bits);
            go(&mut l, id, steps, 4.0, [6.0, 0.0, 0.0], [0.0, 1.0, 0.0], &mut |_, _| {});
            go(&mut l, id, steps, 40.0, [0.0; 3], [0.0, 1.0, 0.0], &mut |_, _| {});
            let places = |l: &Loom| -> Vec<V3> {
                let c = l.cloths[id as usize].as_ref().unwrap();
                (0..c.at.x.len()).map(|p| c.at.get(p)).collect()
            };
            let was = places(&l);
            go(&mut l, id, steps, 1.0, [0.0; 3], [0.0, 1.0, 0.0], &mut |_, _| {});
            let gone = was.iter().zip(places(&l)).map(|(a, b)| add(b, *a, -1.0)).map(|d| dot(d, d).sqrt()).fold(0.0, f32::max);
            let (out, low) = (ask(&mut l, id, 4.0), ask(&mut l, id, 5.0));
            println!("{size:?} after 40 s of calm: goes {gone:.4} m in a second, end {out:.2} out {low:.2} down");
            bad += (gone > 0.02 * size.1 || out.abs() > 0.45 * size.0 as f64 || low < 0.75 * size.0 as f64) as u32;
        }
        assert_eq!(bad, 0, "does not hang still");
    }
    /// A hitch of half a second, a car put elsewhere that looks the other way, a mast that leans and turns, a gale from one picture to the next, a
    /// brake at 200 km/h, another grid: the cloth stays whole and off its mast, and no point leaps.
    #[test]
    fn nothing_throws_it_about() {
        for (grid, size, mast, kg, bits, steps) in KINDS {
            let mut l = Loom::default();
            let id = hang(&mut l, grid, size, mast, kg, if bits > 1.0 { 2.0 } else { bits });
            let mut was: Option<Vec<V3>> = None;
            for k in 0..1200 {
                let (mut up, mut side, mut wind, mut pull, mut dt) = ([0.0, 1.0, 0.0], [1.0, 0.0, 0.0], [5.0, 0.0, 2.0], [0.0; 3], 1.0 / 60.0);
                match k {
                    200 => dt = 0.5,
                    300..=399 => wind = [-40.0, 3.0, 30.0],
                    400..=499 => (side, wind) = ([-0.6, 0.0, 0.8], [0.0; 3]),
                    500..=599 => up = unit([0.1 * wave(k as f32 / 200.0), 1.0, 0.1 * wave(k as f32 / 130.0)], up),
                    600..=699 => (side, pull) = ([(wave(k as f32 / 300.0)), 0.0, (wave(k as f32 / 300.0 + 0.25))], [60.0, 0.0, 0.0]),
                    700..=799 => wind = [55.0, 0.0, 0.0],
                    800 => (wind, pull) = ([f32::MAX, 0.0, 0.0], [1e9, 0.0, 0.0]),
                    _ => {}
                }
                l.io = vec![
                    id, steps, 0.0, 0.0, 0.0, up[0], up[1], up[2], side[0], side[1], side[2], wind[0], wind[1], wind[2], pull[0], pull[1], pull[2], 0.0, 0.0, 1.0, -1.0,
                    0.0, 0.0, 0.0,
                ];
                l.run(1, 0, dt);
                if k == 900 || k == 1000 {
                    l.io = if k == 900 { vec![id, 6.0, 4.0] } else { vec![id, grid.0, grid.1] };
                    assert_eq!(l.order(2, 3), 0.0);
                }
                let (long, near, whole) = (ask(&mut l, id, 0.0), ask(&mut l, id, 1.0), ask(&mut l, id, 3.0));
                let put = k >= 200 && k % 100 < 6;
                assert!(whole == 1.0 && near > if put { -0.03 } else { -0.01 }, "{size:?} picture {k}: {near} off the mast");
                // (A tenth of a second after it was put elsewhere or on another grid it may be drawn in from a little more.)
                // A small flag thrown over its own thin staff has a thread across it, the one end on this side and the other on that.
                let across = size.0 < 1.0 && (600..800).contains(&k);
                assert!(long < if across { 0.6 } else if put { 0.08 } else { 0.03 }, "{size:?} picture {k}: stretched {long}");
                let c = l.cloths[id as usize].as_ref().unwrap();
                let now: Vec<V3> = (0..c.at.x.len()).map(|p| c.at.get(p)).collect();
                if let Some(was) = was.filter(|w| w.len() == now.len() && k > 10 && k != 400 && k != 500 && k != 600 && k != 700 && k != 200) {
                    for (a, b) in was.iter().zip(&now) {
                        let d = add(*a, *b, -1.0);
                        assert!(dot(d, d).sqrt() < 0.03 + 1.1 * (size.0 * 0.5).max(size.1), "{size:?} picture {k} leapt {d:?}");
                    }
                }
                was = Some(now);
            }
        }
    }
}
