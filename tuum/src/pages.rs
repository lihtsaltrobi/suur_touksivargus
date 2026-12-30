//! The large buffers in which the numbers of what is drawn lie side by side (its place, its bones, a program's own), as public/webgpu-lean.js
//! slots() keeps them: the same places, the same cells, the same pieces sent. The bytes are the core's, so that both the host's numbers and
//! the matrices the core writes itself (orders.rs) go out together; the host has a buffer of the card's for each page and sends the ranges.
use std::collections::BTreeMap;

/// Bytes of one page; two changed cells nearer than NEAR bytes go out as one piece.
pub const ROOM: usize = 1 << 18;
const NEAR: usize = 1024;
pub const NONE: u32 = u32::MAX;

struct Page {
    data: Box<[f32]>,
    used: usize,
    dirty: Box<[u8]>,
    /// Between which cells something is new.
    from: usize,
    to: usize,
}
#[derive(Clone, Copy)]
pub struct Slot {
    pub page: u32,
    /// Where it begins in its page and how long it is, in numbers.
    pub at: usize,
    pub size: usize,
    kind: u32,
    live: bool,
}
pub struct Pages {
    /// Numbers in a cell: a slot begins where the card lets a bind group begin.
    step: usize,
    pages: Vec<Page>,
    slots: Vec<Slot>,
    /// The page in use for each kind, and what was given back, by size and kind.
    last: BTreeMap<u32, usize>,
    free: BTreeMap<(usize, u32), Vec<u32>>,
    any: bool,
    /// Page, first byte, bytes: what to send.
    pub ranges: Vec<[u32; 3]>,
}

impl Page {
    fn mark(&mut self, from: usize, to: usize) {
        self.dirty[from..to].fill(1);
        self.from = self.from.min(from);
        self.to = self.to.max(to);
    }
}
impl Pages {
    /// step: bytes, the card's minUniformBufferOffsetAlignment (a power of two from 32 on).
    pub fn new(step: usize) -> Self {
        let step = if step.is_power_of_two() && (32..=ROOM).contains(&step) { step / 4 } else { 64 };
        Pages { step, pages: vec![], slots: vec![], last: BTreeMap::new(), free: BTreeMap::new(), any: false, ranges: vec![] }
    }
    /// A place of so many bytes among others of its kind; NONE when it does not fit into a page.
    pub fn take(&mut self, bytes: usize, kind: u32) -> u32 {
        if bytes == 0 || bytes > ROOM {
            return NONE;
        }
        let size = bytes.div_ceil(16) * 4;
        if let Some(n) = self.free.get_mut(&(size, kind)).and_then(Vec::pop) {
            self.slots[n as usize].live = true;
            return n;
        }
        let wide = size.div_ceil(self.step) * self.step;
        let page = match self.last.get(&kind) {
            Some(&p) if self.pages[p].used + wide <= ROOM / 4 => p,
            _ => {
                let cells = ROOM / 4 / self.step;
                self.pages.push(Page { data: vec![0.0; ROOM / 4].into(), used: 0, dirty: vec![0; cells].into(), from: usize::MAX, to: 0 });
                self.last.insert(kind, self.pages.len() - 1);
                self.pages.len() - 1
            }
        };
        let at = self.pages[page].used;
        self.pages[page].used += wide;
        self.slots.push(Slot { page: page as u32, at, size, kind, live: true });
        self.slots.len() as u32 - 1
    }
    /// Its owner is gone: the next one of that size and kind gets it.
    pub fn give(&mut self, slot: u32) -> bool {
        match self.slots.get_mut(slot as usize) {
            Some(s) if s.live => {
                s.live = false;
                self.free.entry((s.size, s.kind)).or_default().push(slot);
                true
            }
            _ => false,
        }
    }
    pub fn slot(&self, slot: u32) -> Option<Slot> {
        self.slots.get(slot as usize).copied().filter(|s| s.live)
    }
    pub fn base(&mut self, page: u32) -> *mut f32 {
        self.pages.get_mut(page as usize).map_or(std::ptr::null_mut(), |p| p.data.as_mut_ptr())
    }
    /// All of it goes out the next time, new or not (it is read by another group from now on).
    pub fn touch(&mut self, slot: u32) {
        if let Some(s) = self.slot(slot) {
            let from = s.at / self.step;
            self.pages[s.page as usize].mark(from, from + s.size.div_ceil(self.step));
            self.any = true;
        }
    }
    /// Numbers into a slot from its `at`-th on; whether anything was new. Only the cells with something new go out.
    pub fn put(&mut self, slot: u32, at: usize, from: &[f32]) -> bool {
        let Some(s) = self.slot(slot) else { return false };
        if at >= s.size {
            return false;
        }
        let from = &from[..from.len().min(s.size - at)];
        let (page, step) = (&mut self.pages[s.page as usize], self.step);
        let (mut i, mut fresh) = (0, false);
        while i < from.len() {
            let to = s.at + at + i;
            let n = (step - to % step).min(from.len() - i);
            let now = &from[i..i + n];
            if page.data[to..to + n] != *now {
                page.data[to..to + n].copy_from_slice(now);
                page.mark(to / step, to / step + 1);
                fresh = true;
            }
            i += n;
        }
        self.any |= fresh;
        fresh
    }
    /// What has to be sent now, in `ranges`; from then on it counts as sent.
    pub fn flush(&mut self) -> usize {
        self.ranges.clear();
        if !self.any {
            return 0;
        }
        self.any = false;
        let bytes = self.step * 4;
        for (n, p) in self.pages.iter_mut().enumerate() {
            let mut i = p.from;
            while i < p.to {
                if p.dirty[i] == 0 {
                    i += 1;
                    continue;
                }
                let mut end = i + 1;
                let mut k = end;
                while k < p.to && (k - end) * bytes < NEAR {
                    if p.dirty[k] != 0 {
                        end = k + 1;
                    }
                    k += 1;
                }
                self.ranges.push([n as u32, (i * bytes) as u32, ((end - i) * bytes) as u32]);
                i = end;
            }
            if p.to > 0 {
                p.dirty[p.from..p.to].fill(0);
            }
            (p.from, p.to) = (usize::MAX, 0);
        }
        self.ranges.len()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn what_is_new_goes_out_in_few_pieces_as_in_webgpu_lean() {
        let mut p = Pages::new(256);
        let slots: Vec<u32> = (0..62).map(|_| p.take(64, 0)).collect();
        assert_eq!((p.slot(slots[1]).unwrap().at * 4, p.flush()), (256, 0));
        p.put(slots[0], 0, &[4.0]);
        p.put(slots[61], 0, &[5.0]);
        p.flush();
        assert_eq!(p.ranges, [[0, 0, 256], [0, 61 * 256, 256]]);
        // As it was: nothing. A few that stand between two go along; more do not.
        assert!(!p.put(slots[0], 0, &[4.0]) && p.flush() == 0);
        p.put(slots[0], 0, &[6.0]);
        p.put(slots[4], 0, &[7.0]);
        p.flush();
        assert_eq!(p.ranges, [[0, 0, 1280]]);
        p.put(slots[0], 0, &[8.0]);
        p.put(slots[5], 0, &[9.0]);
        assert_eq!(p.flush(), 2);
        p.touch(slots[3]);
        p.flush();
        assert_eq!(p.ranges, [[0, 768, 256]]);
    }
    #[test]
    fn of_a_wide_one_only_the_cells_with_something_new_go_out() {
        let mut p = Pages::new(256);
        let s = p.take(8192, 0);
        let mut v = vec![0.0; 2048];
        (v[0], v[64], v[2047]) = (1.0, 1.0, 2.0);
        assert!(p.put(s, 0, &v));
        p.flush();
        assert_eq!(p.ranges, [[0, 0, 512], [0, 8192 - 256, 256]]);
        // Longer than its place: the rest is not written into its neighbour's.
        let next = p.take(16, 0);
        p.put(s, 2040, &[3.0; 100]);
        let at = p.slot(next).unwrap().at;
        assert_eq!(p.pages[0].data[at], 0.0);
    }
    #[test]
    fn a_place_given_back_is_used_again_and_kinds_lie_apart() {
        let mut p = Pages::new(256);
        let (a, b) = (p.take(64, 0), p.take(64, 1));
        assert_ne!(p.slot(a).unwrap().page, p.slot(b).unwrap().page);
        assert!(p.give(a) && !p.give(a) && p.slot(a).is_none() && !p.put(a, 0, &[1.0]));
        assert_ne!(p.take(80, 0), a);
        assert_eq!(p.take(60, 0), a);
        assert_eq!((p.take(ROOM + 1, 0), p.take(0, 0)), (NONE, NONE));
        let big = p.take(ROOM, 0);
        assert_ne!(p.slot(big).unwrap().page, 0);
    }
}
