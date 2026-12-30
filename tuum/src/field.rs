//! Things that stand still, by the thousand, in long rows of numbers: the same rows go to the graphics card as they are.
use std::collections::HashMap;

#[derive(Default)]
pub struct Field {
    x: Vec<f32>,
    y: Vec<f32>,
    z: Vec<f32>,
    /// The ball's radius; below zero: nothing stands here.
    r: Vec<f32>,
    groups: HashMap<u32, (usize, usize)>,
    /// Empty stretches (start, length), by start; neighbours are joined.
    holes: Vec<(usize, usize)>,
    next: u32,
}

impl Field {
    pub fn size(&self) -> usize {
        self.x.len()
    }
    pub fn add(&mut self, balls: &[f32]) -> u32 {
        let n = balls.len() / 4;
        let at = match self.holes.iter().position(|h| h.1 >= n) {
            Some(k) => {
                let (start, len) = self.holes[k];
                if len == n {
                    self.holes.remove(k);
                } else {
                    self.holes[k] = (start + n, len - n);
                }
                start
            }
            None => {
                let start = self.size();
                for v in [&mut self.x, &mut self.y, &mut self.z, &mut self.r] {
                    v.resize(start + n, -1.0);
                }
                start
            }
        };
        for (i, b) in balls.chunks_exact(4).enumerate() {
            (self.x[at + i], self.y[at + i], self.z[at + i], self.r[at + i]) = (b[0], b[1], b[2], b[3].max(0.0));
        }
        self.next += 1;
        self.groups.insert(self.next, (at, n));
        self.next
    }
    pub fn first(&self, group: u32) -> u32 {
        self.groups.get(&group).map_or(u32::MAX, |g| g.0 as u32)
    }
    pub fn take(&mut self, group: u32) -> bool {
        let Some((at, n)) = self.groups.remove(&group) else { return false };
        if n == 0 {
            return true;
        }
        self.r[at..at + n].fill(-1.0);
        let k = self.holes.partition_point(|h| h.0 < at);
        self.holes.insert(k, (at, n));
        if k + 1 < self.holes.len() && at + n == self.holes[k + 1].0 {
            self.holes[k].1 += self.holes.remove(k + 1).1;
        }
        if k > 0 && self.holes[k - 1].0 + self.holes[k - 1].1 == at {
            self.holes[k - 1].1 += self.holes.remove(k).1;
        }
        true
    }
    pub fn seen(&self, planes: &[[f32; 4]; 6], eye: &[f32; 3], far: f32, out: &mut [u32]) -> usize {
        let n = self.size();
        let (x, y, z, r) = (&self.x[..n], &self.y[..n], &self.z[..n], &self.r[..n]);
        let mut found = 0;
        for i in 0..n {
            let mut inside = r[i] >= 0.0;
            for p in planes {
                inside &= p[0] * x[i] + p[1] * y[i] + p[2] * z[i] + p[3] >= -r[i];
            }
            let (dx, dy, dz, reach) = (x[i] - eye[0], y[i] - eye[1], z[i] - eye[2], far + r[i]);
            inside &= dx * dx + dy * dy + dz * dz <= reach * reach;
            // Written always and counted only when seen: no branch to guess, and `found` never passes `i`.
            out[found] = i as u32;
            found += inside as usize;
        }
        found
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const ALL: [[f32; 4]; 6] = [[0.0, 0.0, 0.0, 1.0]; 6];
    #[test]
    fn a_taken_group_is_not_seen_and_its_place_is_used_again() {
        let mut f = Field::default();
        let a = f.add(&[0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 1.0]);
        let b = f.add(&[2.0, 0.0, 0.0, 1.0]);
        let mut out = [0; 8];
        assert!(f.take(a) && !f.take(a));
        assert_eq!((f.seen(&ALL, &[0.0; 3], 10.0, &mut out), out[0]), (1, 2));
        let c = f.add(&[3.0, 0.0, 0.0, 1.0]);
        assert_eq!((f.first(c), f.first(b), f.size()), (0, 2, 3));
        assert!(f.take(c) && f.take(b));
        assert_eq!(f.holes, vec![(0, 3)]);
    }
    #[test]
    fn what_is_behind_a_plane_or_too_far_is_not_seen() {
        let mut f = Field::default();
        f.add(&[5.0, 0.0, 0.0, 1.0, -5.0, 0.0, 0.0, 1.0, -0.5, 0.0, 0.0, 1.0, 50.0, 0.0, 0.0, 1.0]);
        let mut planes = ALL;
        planes[0] = [1.0, 0.0, 0.0, 0.0];
        let mut out = [0; 4];
        assert_eq!(f.seen(&planes, &[0.0; 3], 20.0, &mut out), 2);
        assert_eq!(out[..2], [0, 2]);
    }
}
