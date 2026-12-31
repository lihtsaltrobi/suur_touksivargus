use tuum_phys::world::{World, HIT, ROW};

fn say(w: &mut World, what: u32, v: &[f64]) -> f64 {
    if w.io.len() < v.len() { w.io.resize(v.len(), 0.0) }
    w.io[..v.len()].copy_from_slice(v);
    w.order(what, v.len())
}
/// Flat ground of 64 m round a place, at a height.
fn ground(w: &mut World, x: f64, z: f64, y: f64) -> f64 {
    let n = 32usize;
    let mut v = vec![x - 32.0, z - 32.0, 2.0, n as f64, n as f64, 0.9, 1.0];
    v.extend(std::iter::repeat(y).take((n + 1) * (n + 1)));
    say(w, 6, &v)
}
fn body(w: &mut World, s: f64, kg: f64, at: [f64; 3], speed: [f64; 3], flags: f64) -> f64 {
    let mut v = vec![s, kg, at[0], at[1], at[2], 0.0, 0.0, 0.0, 1.0];
    v.extend(speed);
    v.extend([0.0, 0.0, 0.0, 0.6, 0.3, 0.05, 0.2, 0.0, flags, 50.0, 0.03]);
    say(w, 2, &v)
}
fn rest(w: &mut World, steps: u32) -> Vec<Vec<f64>> {
    let mut last: Vec<Vec<f64>> = Vec::new();
    for _ in 0..steps {
        let n = w.step(1);
        for r in w.out[..n * ROW].chunks(ROW) {
            last.retain(|l| l[0] != r[0]);
            last.push(r.to_vec());
        }
    }
    last.sort_by(|a, b| a[0].total_cmp(&b[0]));
    last
}
// Võru is 220 km from the middle of the map: the same trial must end the same there.
const PLACES: [[f64; 2]; 3] = [[0.0, 0.0], [130_000.0, 118_000.0], [-61_000.0, 207_345.0]];

#[test]
fn a_stack_of_five_stands_and_falls_the_same_everywhere() {
    let mut ends = Vec::new();
    for [x, z] in PLACES {
        let mut w = World::default();
        assert!(ground(&mut w, x, z, 12.0) >= 0.0);
        let s = say(&mut w, 0, &[0.0, 0.25, 0.2, 0.2]);
        for i in 0..5 {
            body(&mut w, s, 8.0, [x, 12.201 + 0.402 * i as f64, z], [0.0; 3], 8.0);
        }
        let l = rest(&mut w, 240);
        assert!(l.iter().all(|r| (r[1] - x).abs() < 0.02 && (r[3] - z).abs() < 0.02), "it stands: {l:?}");
        assert!((l[4][2] - 13.8).abs() < 0.03, "{}", l[4][2]);
        assert_eq!(w.step(1), 0, "and sleeps");
        let ball = say(&mut w, 0, &[1.0, 0.3]);
        body(&mut w, ball, 40.0, [x - 4.0, 12.9, z], [12.0, 1.0, 0.0], 9.0);
        let l = rest(&mut w, 60);
        assert!(!w.hits.is_empty() || l.iter().filter(|r| r[0] < 5.0).any(|r| (r[1] - x).abs() > 0.3), "it falls: {l:?}");
        ends.push(rest(&mut w, 600).iter().map(|r| [r[1] - x, r[2], r[3] - z]).collect::<Vec<_>>());
    }
    for e in &ends[1..] {
        assert_eq!(e, &ends[0]);
    }
}
#[test]
fn a_fast_ball_does_not_pass_a_thin_wall_and_tells_of_the_blow() {
    let mut w = World::default();
    ground(&mut w, 0.0, 0.0, 0.0);
    say(&mut w, 7, &[5.0, 2.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.8, 1.0, 0.0, 0.05, 2.0, 3.0]);
    let s = say(&mut w, 0, &[1.0, 0.11]);
    body(&mut w, s, 0.45, [0.0, 1.0, 0.0], [60.0, 0.0, 0.0], 9.0);
    let mut blow = 0.0f64;
    let mut far = 0.0f64;
    for _ in 0..120 {
        let n = w.step(1);
        for r in w.out[..n * ROW].chunks(ROW) { far = far.max(r[1]) }
        for h in w.hits.chunks(HIT) { blow = blow.max(h[2]) }
    }
    assert!(far < 5.0, "{far}");
    assert!(blow > 20.0, "{blow}");
}
#[test]
fn nothing_falls_through_the_ground_nor_into_a_hole_that_is_not_there() {
    let mut w = World::default();
    let n = 64usize;
    let mut v = vec![-32.0, -32.0, 1.0, n as f64, n as f64, 0.9, 1.0];
    for r in 0..=n { for c in 0..=n { v.push(((r as f64) * 0.3).sin() * 0.6 + (c as f64) * 0.05) } }
    assert!(say(&mut w, 6, &v) >= 0.0);
    let s = [say(&mut w, 0, &[0.0, 0.3, 0.3, 0.3]), say(&mut w, 0, &[1.0, 0.2]), say(&mut w, 0, &[3.0, 0.45, 0.25])];
    for i in 0..60 { body(&mut w, s[i % 3], 10.0, [(i % 8) as f64 - 4.0, 4.0 + (i / 8) as f64, (i % 7) as f64 - 3.0], [2.0, 0.0, 1.0], 0.0); }
    let l = rest(&mut w, 900);
    assert!(l.iter().all(|r| r[2] > -1.0 && r[2] < 5.0), "{:?}", l.iter().map(|r| r[2]).fold(9e9, f64::min));
}
#[test]
fn what_rolls_comes_to_rest_and_rest_costs_nothing() {
    let mut w = World::default();
    let mut v = vec![-32.0, -32.0, 1.0, 64.0, 64.0, 0.9, 1.0];
    for _ in 0..=64 { for c in 0..=64 { v.push(c as f64 * 0.02) } } // 2 %: what a street has
    say(&mut w, 6, &v);
    let s = [say(&mut w, 0, &[1.0, 0.2]), say(&mut w, 0, &[3.0, 0.45, 0.27])];
    body(&mut w, s[0], 5.0, [0.0, 1.0, 0.0], [3.0, 0.0, 0.0], 0.0);
    body(&mut w, s[1], 12.0, [0.0, 1.2, 4.0], [3.0, 0.0, 0.0], 0.0);
    // A led one that stands still wakes nobody.
    let me = say(&mut w, 0, &[2.0, 0.5, 0.3]);
    let me = body(&mut w, me, 80.0, [10.0, 1.1, 0.0], [0.0; 3], 4.0);
    let mut steps = 0;
    while w.step(1) > 0 { steps += 1; assert!(steps < 900, "it still rolls") }
    assert_eq!(w.step(600), 0);
    // It walks into the ball: the ball goes.
    let at = w.order(13, 0); assert_eq!(at, 3.0);
    let mut went = false;
    for i in 0..400 {
        let mut o = vec![me, 10.0 - i as f64 * 0.05, 1.05, 0.0]; o.extend([0.0, 0.0, 0.0, 1.0]);
        say(&mut w, 5, &o);
        went |= w.step(1) > 0;
    }
    assert!(went);
}
#[test]
fn what_lies_falls_when_the_ground_goes() {
    let mut w = World::default();
    let g = ground(&mut w, 0.0, 0.0, 5.0);
    ground(&mut w, 0.0, 0.0, 0.0);
    let s = say(&mut w, 0, &[0.0, 0.3, 0.3, 0.3]);
    body(&mut w, s, 10.0, [0.0, 5.3, 0.0], [0.0; 3], 0.0);
    rest(&mut w, 200);
    assert_eq!(w.step(1), 0);
    say(&mut w, 9, &[g]);
    let l = rest(&mut w, 200);
    assert!(l.len() == 1 && (l[0][2] - 0.3).abs() < 0.02, "{l:?}");
}
