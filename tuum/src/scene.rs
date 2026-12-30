//! Where the things of the scene are. The host's objects write their places straight into these rows (position 3, quaternion 4, scale 3) and
//! read their matrices from them, so nobody goes through the objects to look for what has moved: the core compares the numbers itself.
//! The arithmetic is three.js's own, operation by operation: the matrices come out the same to the last bit.

pub const AUTO: u8 = 1; // its matrix follows from its place (matrixAutoUpdate)
pub const NEEDS: u8 = 2; // its matrix was set by hand (matrixWorldNeedsUpdate)
pub const FOLLOWS: u8 = 4; // its place in the world follows from its parent's (matrixWorldAutoUpdate)
pub const OWN: u8 = 8; // the host makes its matrix itself (a skirt from the legs)
pub const WATCH: u8 = 16; // something kept that others hang on: only its place in the world is here, written by the host whenever it likes
pub const HERE: u8 = 128; // the row is in use
/// In `state`: moved in the last walk.
pub const MOVED: u8 = 1;
const NONE: i32 = -1;

pub struct Scene {
    pub place: Vec<[f64; 10]>,
    pub made: Vec<[f64; 10]>,
    pub local: Vec<[f64; 16]>,
    pub world: Vec<[f64; 16]>,
    pub flags: Vec<u8>,
    pub state: Vec<u8>,
    pub parent: Vec<i32>,
    /// Rows, each after its parent.
    order: Vec<u32>,
}

fn compose(p: &[f64; 10], m: &mut [f64; 16]) {
    let [px, py, pz, x, y, z, w, sx, sy, sz] = *p;
    let (x2, y2, z2) = (x + x, y + y, z + z);
    let (xx, xy, xz, yy, yz, zz) = (x * x2, x * y2, x * z2, y * y2, y * z2, z * z2);
    let (wx, wy, wz) = (w * x2, w * y2, w * z2);
    *m = [
        (1.0 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0.0,
        (xy - wz) * sy, (1.0 - (xx + zz)) * sy, (yz + wx) * sy, 0.0,
        (xz + wy) * sz, (yz - wx) * sz, (1.0 - (xx + yy)) * sz, 0.0,
        px, py, pz, 1.0,
    ];
}
fn multiply(a: &[f64; 16], b: &[f64; 16]) -> [f64; 16] {
    let mut out = [0.0; 16];
    for c in 0..4 {
        for r in 0..4 {
            out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        }
    }
    out
}

impl Scene {
    pub fn new(rows: usize) -> Self {
        // (Zeroed memory costs nothing before it is written to; NaN would be written at once, so `made` is told apart by its w and scale: all 0.)
        Scene {
            place: vec![[0.0; 10]; rows],
            made: vec![[0.0; 10]; rows],
            local: vec![[0.0; 16]; rows],
            world: vec![[0.0; 16]; rows],
            flags: vec![0; rows],
            state: vec![0; rows],
            parent: vec![NONE; rows],
            order: vec![],
        }
    }
    /// Lays out the first `rows` rows, parents first. To be asked after anything was put in or taken out.
    pub fn lay(&mut self, rows: usize) {
        self.order.clear();
        let mut deep = vec![-1i32; rows];
        let (mut most, mut path) = (0usize, Vec::new());
        for i in 0..rows {
            if self.flags[i] & HERE == 0 {
                self.state[i] = 0;
                continue;
            }
            let mut at = i;
            while deep[at] < 0 {
                path.push(at);
                match self.parent[at] {
                    p if p >= 0 && (p as usize) < rows && self.flags[p as usize] & HERE != 0 && path.len() <= rows => at = p as usize,
                    _ => {
                        deep[at] = 0;
                        path.pop();
                    }
                }
            }
            while let Some(q) = path.pop() {
                deep[q] = deep[self.parent[q] as usize] + 1;
                most = most.max(deep[q] as usize);
            }
        }
        // Sorted by depth, counting.
        let mut from = vec![0usize; most + 2];
        for &d in deep.iter().filter(|d| **d >= 0) {
            from[d as usize + 1] += 1;
        }
        for d in 0..=most {
            from[d + 1] += from[d];
        }
        self.order.resize(from[most + 1], 0);
        for i in 0..rows {
            if deep[i] >= 0 {
                let d = deep[i] as usize;
                self.order[from[d]] = i as u32;
                from[d] += 1;
            }
        }
    }
    /// Makes the matrices of what has moved, and of all that hangs on it. Answers how many.
    pub fn walk(&mut self) -> usize {
        let mut n = 0;
        for &i in &self.order {
            let i = i as usize;
            let (flags, p) = (self.flags[i], self.parent[i]);
            if flags & WATCH != 0 {
                let moved = self.world[i] != self.local[i];
                self.local[i] = self.world[i];
                self.state[i] = moved as u8;
                n += moved as usize;
                continue;
            }
            let above = p >= 0 && self.flags[p as usize] & HERE != 0;
            let mut fresh = flags & NEEDS != 0 || above && self.state[p as usize] & MOVED != 0;
            if flags & (AUTO | OWN) == AUTO && self.place[i] != self.made[i] {
                self.made[i] = self.place[i];
                compose(&self.place[i], &mut self.local[i]);
                fresh = true;
            }
            if !fresh {
                self.state[i] = 0;
                continue;
            }
            n += 1;
            if flags & FOLLOWS != 0 {
                self.world[i] = if above { multiply(&self.world[p as usize], &self.local[i]) } else { self.local[i] };
            }
            self.flags[i] = flags & !NEEDS;
            self.state[i] = MOVED;
        }
        n
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn put(s: &mut Scene, i: usize, parent: i32, x: f64, flags: u8) {
        s.place[i] = [x, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 1.0];
        (s.parent[i], s.flags[i]) = (parent, flags | HERE);
    }
    #[test]
    fn a_child_in_an_earlier_row_than_its_parent_follows_it() {
        let mut s = Scene::new(4);
        put(&mut s, 0, 2, 1.0, AUTO | FOLLOWS);
        put(&mut s, 2, 3, 10.0, AUTO | FOLLOWS);
        put(&mut s, 3, -1, 0.0, WATCH);
        compose(&[100.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 1.0], &mut s.world[3]);
        s.lay(4);
        assert_eq!((s.walk(), s.world[0][12]), (3, 111.0));
        assert_eq!(s.walk(), 0);
        s.place[2][0] = 20.0;
        assert_eq!((s.walk(), s.world[0][12], s.state[3]), (2, 121.0, 0));
        // What they hang on is moved by the host.
        s.world[3][12] = 200.0;
        assert_eq!((s.walk(), s.world[0][12]), (3, 221.0));
        // Kept from now on: it stays, whatever its numbers say.
        s.flags[2] &= !AUTO;
        s.place[2][0] = 30.0;
        assert_eq!((s.walk(), s.world[0][12]), (0, 221.0));
    }
    #[test]
    fn a_ring_of_parents_does_not_hang_it() {
        let mut s = Scene::new(2);
        put(&mut s, 0, 1, 1.0, AUTO | FOLLOWS);
        put(&mut s, 1, 0, 1.0, AUTO | FOLLOWS);
        s.lay(2);
        s.walk();
    }
}
