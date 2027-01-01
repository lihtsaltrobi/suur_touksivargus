//! One world of bodies that push each other. The contact solver is Rapier's (a library in Rust); nothing of it shows outside this file, so it
//! can be changed for another. Places are given and told in the map's metres (f64); inside they are counted from `origin`, because an f32 has no
//! centimetres left 20 km away from the map's middle.
use rapier3d::parry::mass_properties::MassProperties;
use rapier3d::parry::utils::Array2;
use rapier3d::prelude::*;
use std::sync::Mutex;

/// Numbers of one row of `out`: id, x, y, z, turn x y z w, speed x y z, spin x y z, 1 when it has come to rest (told once).
pub const ROW: usize = 15;
/// Numbers of one row of `hits`: id, id of the other or -1, impulse (kg m/s), x, y, z.
pub const HIT: usize = 6;
pub const STEP: f32 = 1.0 / 60.0;
/// So far may the origin be from where things happen, m.
const FAR: f64 = 1500.0;

struct Kept {
    body: RigidBodyHandle,
    told: bool, // it moved when last told of
    roll: f32,  // rolling resistance: the share of its weight that holds a rolling thing back
    r: f32,     // m, how far its middle is off the ground when it rolls
    water: Option<Water>,
}
/// B2357: the water a body is in or over. Its shape is taken as some dozens of small cells; each is lifted by the water it presses away and held
/// back by what it moves through, at its own place, so that a thing turns to its natural side by itself.
struct Water {
    cells: Vec<Vector>, // their middles, in the body's own frame
    size: Vector,       // of one cell, m
    level: f32,         // how high the surface is there, m
    volume: f32,        // what the whole of it presses away, m³: its weight / its density
    across: f32,        // m², what of it meets the water it moves through
    flow: Vector,       // how the surface drifts, m/s
}
/// Density of water (kg/m³), the drag of a blunt thing in it, and how soon (1/s) the last small movement dies, which makes waves only.
const WATER: f32 = 1000.0;
const DRAG: f32 = 0.6;
const CALM: f32 = 1.5;
/// Cells along each side of a body's box.
const CELLS: usize = 4;
struct Heard(Mutex<Vec<(ColliderHandle, ColliderHandle, f32, Vector)>>);
impl EventHandler for Heard {
    fn handle_collision_event(&self, _: &RigidBodySet, _: &ColliderSet, _: CollisionEvent, _: Option<&ContactPair>) {}
    fn handle_soft_body_tear_event(&self, _: &SoftBodySet, _: &SoftBodyTearEvent) {}
    fn handle_contact_force_event(&self, dt: f32, _: &RigidBodySet, c: &ColliderSet, pair: &ContactPair, force: f32) {
        let at = pair
            .find_deepest_contact()
            .and_then(|(_, p)| c.get(pair.collider1).map(|c| *c.position() * p.local_p1))
            .unwrap_or(Vector::ZERO);
        self.0.lock().unwrap().push((pair.collider1, pair.collider2, force * dt, at));
    }
}
/// The ground comes in pieces, and the library takes the outer edge of one for the edge of a table: what slid over the seam met an edge that is not
/// there and stopped dead. So in a piece's outermost cells the ground pushes the way its own face looks.
struct Seams;
impl PhysicsHooks for Seams {
    fn modify_solver_contacts(&self, c: &mut ContactModificationContext) {
        let (one, two) = (c.collider1, c.collider2);
        let (Some(a), Some(b)) = (c.colliders.get(one), c.colliders.get(two)) else { return };
        let first = a.shape().as_heightfield().is_some();
        let ground = if first { a } else { b };
        let Some(field) = ground.shape().as_heightfield() else { return };
        let at = ground.translation();
        let Some(m) = c.rigid_mut() else { return };
        let id = if first { m.manifold.subshape1 } else { m.manifold.subshape2 };
        let (rows, cols) = (field.nrows(), field.ncols());
        let cell = id as usize % (rows * cols);
        let (i, j) = (cell % rows, cell / rows);
        if i > 0 && j > 0 && i + 1 < rows && j + 1 < cols {
            return;
        }
        let Some(face) = field.triangle_at_id(id) else { return };
        let Some(up) = face.normal() else { return };
        let up = if up.y < 0.0 { -up } else { up };
        let now = if first { *m.normal } else { -*m.normal };
        let same = now.dot(up);
        if same > 0.999 || same < -0.3 {
            return; // right already, or it is met from below (a bridge)
        }
        *m.normal = if first { up } else { -up };
        for s in m.solver_contacts.iter_mut() {
            let body = if first { s.anchor2 } else { s.anchor1 };
            s.dist = (body - at - face.a).dot(up);
            let foot = body - up * s.dist;
            if first {
                s.anchor1 = foot;
            } else {
                s.anchor2 = foot;
            }
        }
    }
}
struct Slab<T>(Vec<Option<T>>, Vec<usize>);
impl<T> Default for Slab<T> {
    fn default() -> Self {
        Slab(Vec::new(), Vec::new())
    }
}
impl<T> Slab<T> {
    fn put(&mut self, v: T) -> usize {
        if let Some(i) = self.1.pop() {
            self.0[i] = Some(v);
            i
        } else {
            self.0.push(Some(v));
            self.0.len() - 1
        }
    }
    fn get(&self, i: usize) -> Option<&T> {
        self.0.get(i)?.as_ref()
    }
    fn take(&mut self, i: usize) -> Option<T> {
        let v = self.0.get_mut(i)?.take()?;
        self.1.push(i);
        Some(v)
    }
}

pub struct World {
    p: PhysicsWorld,
    origin: [f64; 2],
    shapes: Slab<SharedShape>,
    bodies: Slab<Kept>,
    grounds: Slab<ColliderHandle>,
    joints: Slab<ImpulseJointHandle>,
    heard: Heard,
    stirred: bool, // something was put, pushed or taken since the last step
    pub io: Vec<f64>,
    pub out: Vec<f64>,
    pub hits: Vec<f64>,
}

fn f(v: &[f64], i: usize) -> f32 {
    v.get(i).copied().unwrap_or(0.0) as f32
}
fn v3(v: &[f64], i: usize) -> Vector {
    Vector::new(f(v, i), f(v, i + 1), f(v, i + 2))
}
fn turn(v: &[f64], i: usize) -> Rotation {
    let q = Rotation::from_xyzw(f(v, i), f(v, i + 1), f(v, i + 2), f(v, i + 3));
    if q.length_squared() < 0.5 { Rotation::IDENTITY } else { q.normalize() }
}
/// A shape from its kind and numbers; how many numbers it took.
fn shape(v: &[f64]) -> Option<(SharedShape, usize)> {
    Some(match f(v, 0) as u32 {
        0 => (SharedShape::cuboid(f(v, 1), f(v, 2), f(v, 3)), 4),
        1 => (SharedShape::ball(f(v, 1)), 2),
        2 => (SharedShape::capsule_y(f(v, 1), f(v, 2)), 3),
        3 => (SharedShape::cylinder(f(v, 1), f(v, 2)), 3),
        4 => {
            let n = f(v, 1) as usize;
            let points: Vec<Vector> = (0..n).map(|i| v3(v, 2 + i * 3)).collect();
            (SharedShape::convex_hull(&points)?, 2 + n * 3)
        }
        // Several in one: how many, then for each its place, its turn and itself.
        5 => {
            let (n, mut at, mut parts) = (f(v, 1) as usize, 2, Vec::new());
            for _ in 0..n {
                let pose = Pose::from_parts(v3(v, at), turn(v, at + 3));
                let (s, used) = shape(v.get(at + 7..)?)?;
                parts.push((pose, s));
                at += 7 + used;
            }
            (SharedShape::compound(parts), at)
        }
        _ => return None,
    })
}

impl Default for World {
    fn default() -> Self {
        let mut p = PhysicsWorld::new();
        p.gravity = Vector::new(0.0, -9.81, 0.0);
        p.integration_parameters.dt = STEP;
        World {
            p,
            origin: [0.0; 2],
            shapes: Slab::default(),
            bodies: Slab::default(),
            grounds: Slab::default(),
            joints: Slab::default(),
            heard: Heard(Mutex::new(Vec::new())),
            stirred: false,
            io: vec![0.0; 256],
            out: Vec::new(),
            hits: Vec::new(),
        }
    }
}

impl World {
    fn near(&self, x: f64, y: f64, z: f64) -> Vector {
        Vector::new((x - self.origin[0]) as f32, y as f32, (z - self.origin[1]) as f32)
    }
    /// Moves the point the places are counted from. Everything keeps its place on the map and its speed; what sleeps sleeps on.
    fn count_from(&mut self, x: f64, z: f64) {
        let by = Vector::new((self.origin[0] - x) as f32, 0.0, (self.origin[1] - z) as f32);
        self.origin = [x, z];
        for (_, b) in self.p.bodies.iter_mut() {
            let mut pose = *b.position();
            pose.translation += by;
            b.set_position(pose, false);
        }
        for (_, c) in self.p.colliders.iter_mut() {
            if c.parent().is_none() {
                let mut pose = *c.position();
                pose.translation += by;
                c.set_position(pose);
            }
        }
    }
    /// The orders of `io`, by number. Each answers a number: an id, or 1 and 0 for done and not done.
    pub fn order(&mut self, what: u32, n: usize) -> f64 {
        let io = std::mem::take(&mut self.io);
        self.stirred |= !matches!(what, 0 | 1 | 12 | 13 | 14 | 18);
        let a = self.answer(what, &io[..n.min(io.len())]);
        self.io = io;
        a.unwrap_or(-1.0)
    }
    fn answer(&mut self, what: u32, v: &[f64]) -> Option<f64> {
        match what {
            // A shape: kind and its numbers.
            0 => Some(self.shapes.put(shape(v)?.0) as f64),
            1 => self.shapes.take(*v.first()? as usize).map(|_| 1.0),
            // A body: shape, kg, place, turn, speed, spin, rub, bounce, damping of speed and spin, how high its weight is off the shape's own
            // middle, flags (1 fast: never through a wall, 2 asleep, 4 moved by the game alone, 8 tells of its blows, 16 its weight
            // lies in the body's own middle, wherever the shape's is), least blow to tell of (N),
            // how much it resists rolling, its group (1 to 31: those of one group do not push each other, 0: none).
            2 => {
                let s = self.shapes.get(v[0] as usize)?.clone();
                let flags = v.get(20).copied().unwrap_or(0.0) as u32;
                if self.p.bodies.is_empty() && self.grounds.0.iter().all(|g| g.is_none()) || (v[2] - self.origin[0]).abs().max((v[4] - self.origin[1]).abs()) > FAR {
                    self.count_from(v[2].round(), v[4].round());
                }
                let half = s.compute_local_aabb().half_extents();
                let r = half.x.min(half.y).min(half.z);
                let own = s.mass_properties(1.0);
                let k = f(v, 1) / own.mass().max(1e-6);
                let mut m: MassProperties = s.mass_properties(k);
                if flags & 16 != 0 {
                    m.local_com = Vector::ZERO;
                }
                m.local_com.y += f(v, 19);
                let mut b = if flags & 4 != 0 { RigidBodyBuilder::kinematic_position_based() } else { RigidBodyBuilder::dynamic() }
                    .pose(Pose::from_parts(self.near(v[2], v[3], v[4]), turn(v, 5)))
                    .linvel(v3(v, 9))
                    .angvel(v3(v, 12))
                    .linear_damping(f(v, 17))
                    .angular_damping(f(v, 18))
                    .ccd_enabled(flags & 1 != 0)
                    .additional_mass_properties(m);
                if flags & 32 != 0 {
                    b = b.additional_solver_iterations(8); // a chain of joints
                    // An arm caught between the body and the ground is let out gently, not shot out with everything that hangs on it.
                    self.p.integration_parameters.normalized_max_corrective_velocity = 1.0;
                }
                if flags & 2 != 0 {
                    b = b.sleeping(true);
                }
                let mut c = ColliderBuilder::new(s).density(0.0).friction(f(v, 15)).restitution(f(v, 16));
                c = c.friction_combine_rule(CoefficientCombineRule::Min).restitution_combine_rule(CoefficientCombineRule::Multiply);
                let group = f(v, 23) as u32;
                if (1..32).contains(&group) {
                    let own = Group::from_bits_truncate(1 << group);
                    c = c.collision_groups(InteractionGroups::new(own, !own, InteractionTestMode::And));
                }
                if flags & 8 != 0 {
                    c = c.active_events(ActiveEvents::CONTACT_FORCE_EVENTS).contact_force_event_threshold(f(v, 21));
                }
                let body = self.p.insert_body(b);
                let id = self.bodies.put(Kept { body, told: flags & 2 == 0, roll: f(v, 22), r, water: None });
                self.p.bodies.get_mut(body)?.user_data = id as u128;
                self.p.insert_collider(c, Some(body));
                Some(id as f64)
            }
            3 => {
                let k = self.bodies.take(v[0] as usize)?;
                self.p.remove_body(k.body).map(|_| 1.0)
            }
            // A blow: body, impulse (kg m/s), where it met it.
            4 => {
                let (h, at) = (self.bodies.get(v[0] as usize)?.body, self.near(v[4], v[5], v[6]));
                self.p.bodies.get_mut(h)?.apply_impulse_at_point(v3(v, 1), at, true);
                Some(1.0)
            }
            // Put somewhere, with a speed: body, place, turn, speed, spin. What the game alone moves goes there within the next step instead.
            5 => {
                let (h, at) = (self.bodies.get(v[0] as usize)?.body, self.near(v[1], v[2], v[3]));
                let b = self.p.bodies.get_mut(h)?;
                if b.is_kinematic() {
                    b.set_next_kinematic_position(Pose::from_parts(at, turn(v, 4)));
                } else {
                    b.set_position(Pose::from_parts(at, turn(v, 4)), true);
                    b.set_linvel(v3(v, 8), true);
                    b.set_angvel(v3(v, 11), true);
                }
                Some(1.0)
            }
            // A piece of ground as a net of heights: x and z of its first corner, metres a cell, cells in x and in z, rub, bounce, heights row by row
            // of z ((cells x + 1) · (cells z + 1)); a height below -9000 makes a hole of the cells that touch it.
            6 => {
                let (d, nx, nz) = (v[2], v[3] as usize, v[4] as usize);
                let h = v.get(7..7 + (nx + 1) * (nz + 1))?;
                let hole = |i: usize| h[i] < -9000.0;
                let (lx, lz) = (nx as f64 * d, nz as f64 * d);
                // Column by column, as the library keeps them.
                let heights = Array2::from_fn(nz + 1, nx + 1, |r, c| if hole(r * (nx + 1) + c) { 0.0 } else { h[r * (nx + 1) + c] as f32 });
                let mut field = HeightField::with_flags(heights, Vector::new(lx as f32, 1.0, lz as f32), HeightFieldFlags::FIX_INTERNAL_EDGES);
                for r in 0..nz {
                    for c in 0..nx {
                        let i = r * (nx + 1) + c;
                        if hole(i) || hole(i + 1) || hole(i + nx + 1) || hole(i + nx + 2) {
                            field.set_cell_status(r, c, HeightFieldCellStatus::CELL_REMOVED);
                        }
                    }
                }
                self.ground(SharedShape::new(field), v[0] + lx / 2.0, 0.0, v[1] + lz / 2.0, f(v, 5), f(v, 6))
            }
            // Something that stands for good, of any of the shapes: place, turn, rub, bounce, the shape's kind and numbers.
            7 => {
                let s = shape(v.get(9..)?)?.0;
                let id = self.ground(s, v[0], v[1], v[2], f(v, 7), f(v, 8))?;
                let h = *self.grounds.get(id as usize)?;
                self.p.colliders.get_mut(h)?.set_rotation(turn(v, 3));
                Some(id)
            }
            // Something that stands for good, of triangles: place, rub, bounce, how many points and triangles, the points from that place, the corners.
            8 => {
                let (np, nt) = (v[5] as usize, v[6] as usize);
                let points: Vec<Vector> = (0..np).map(|i| v3(v, 7 + i * 3)).collect();
                let c = v.get(7 + np * 3..7 + np * 3 + nt * 3)?;
                let corners = c.chunks_exact(3).map(|t| [t[0] as u32, t[1] as u32, t[2] as u32]).collect();
                let s = SharedShape::trimesh_with_flags(points, corners, TriMeshFlags::FIX_INTERNAL_EDGES).ok()?;
                self.ground(s, v[0], v[1], v[2], f(v, 3), f(v, 4))
            }
            9 => {
                let h = self.grounds.take(v[0] as usize)?;
                self.p.remove_collider(h).map(|_| 1.0)
            }
            // A joint of two bodies: a, b, where it is on each of them, how far it bends out of its rest (rad; 0 for not at all, over 3 for freely), how
            // stiffly it holds that rest (N m/rad for each kg m² that hangs on it) and how much that is damped.
            10 => {
                let (a, b) = (self.bodies.get(v[0] as usize)?.body, self.bodies.get(v[1] as usize)?.body);
                let (bend, stiff, damp) = (f(v, 8), f(v, 9), f(v, 10));
                let mut j = GenericJointBuilder::new(JointAxesMask::LOCKED_SPHERICAL_AXES).local_anchor1(v3(v, 2)).local_anchor2(v3(v, 5)).contacts_enabled(false);
                for x in [JointAxis::AngX, JointAxis::AngY, JointAxis::AngZ] {
                    if bend < 3.0 {
                        j = j.limits(x, [-bend, bend]);
                    }
                    if stiff > 0.0 || damp > 0.0 {
                        j = j.motor_model(x, MotorModel::AccelerationBased).motor_position(x, 0.0, stiff, damp);
                    }
                }
                let h = self.p.insert_impulse_joint(a, b, j.build());
                Some(self.joints.put(h) as f64)
            }
            // A limb's joint: as 10, but round x it goes from one angle to another (a knee bends one way), and round y and z each its own way out;
            // last the angle round x it is drawn to.
            15 => {
                let (a, b) = (self.bodies.get(v[0] as usize)?.body, self.bodies.get(v[1] as usize)?.body);
                let (stiff, damp) = (f(v, 12), f(v, 13));
                let mut locked = JointAxesMask::LOCKED_SPHERICAL_AXES;
                for (i, x) in [(10, JointAxesMask::ANG_Y), (11, JointAxesMask::ANG_Z)] {
                    if f(v, i) <= 0.0 {
                        locked |= x; // a hinge
                    }
                }
                let mut j = GenericJointBuilder::new(locked).local_anchor1(v3(v, 2)).local_anchor2(v3(v, 5)).contacts_enabled(false);
                for (x, low, high) in [(JointAxis::AngX, f(v, 8), f(v, 9)), (JointAxis::AngY, -f(v, 10), f(v, 10)), (JointAxis::AngZ, -f(v, 11), f(v, 11))] {
                    if x != JointAxis::AngX && high <= 0.0 {
                        continue;
                    }
                    j = j.limits(x, [low, high]).motor_model(x, MotorModel::AccelerationBased).motor_position(x, if x == JointAxis::AngX { f(v, 14) } else { 0.0 }, stiff, damp);
                }
                let h = self.p.insert_impulse_joint(a, b, j.build());
                Some(self.joints.put(h) as f64)
            }
            11 => {
                let h = self.joints.take(v[0] as usize)?;
                self.p.remove_impulse_joint(h).map(|_| 1.0)
            }
            // Other muscles for a joint: which, how stiff, how damped.
            17 => {
                let j = self.p.impulse_joints.get_mut(*self.joints.get(v[0] as usize)?, true)?;
                for x in [JointAxis::AngX, JointAxis::AngY, JointAxis::AngZ] {
                    j.data.set_motor_position(x, 0.0, f(v, 1), f(v, 2));
                }
                Some(1.0)
            }
            // Another shape for a body; its weight stays as it was.
            16 => {
                let s = self.shapes.get(v[1] as usize)?.clone();
                let c = *self.p.bodies.get(self.bodies.get(v[0] as usize)?.body)?.colliders().first()?;
                self.p.colliders.get_mut(c)?.set_shape(s);
                Some(1.0)
            }
            // How many move, sleep or stand.
            12 => Some(self.p.islands.num_active_bodies() as f64),
            13 => Some(self.p.bodies.len() as f64),
            // How much its speed and its spin are damped from now on.
            14 => {
                let b = self.p.bodies.get_mut(self.bodies.get(v[0] as usize)?.body)?;
                b.set_linear_damping(f(v, 1));
                b.set_angular_damping(f(v, 2));
                Some(1.0)
            }
            // The water where a body is: body, how high the surface is (below -9000: no water there), the volume the body presses away when it is all
            // under, the drift of the surface in x and z. Wakes nobody. Without numbers: whether this core knows water at all.
            18 => {
                if v.is_empty() {
                    return Some(1.0);
                }
                let k = self.bodies.0.get_mut(v[0] as usize)?.as_mut()?;
                if v.get(1).is_none_or(|l| *l < -9000.0) {
                    k.water = None;
                    return Some(1.0);
                }
                let (level, volume, flow) = (f(v, 1), f(v, 2), Vector::new(f(v, 3), 0.0, f(v, 4)));
                if let Some(w) = k.water.as_mut() {
                    (w.level, w.volume, w.flow) = (level, volume, flow);
                    return Some(1.0);
                }
                let b = self.p.bodies.get(k.body)?;
                let c = self.p.colliders.get(*b.colliders().first()?)?;
                let all = c.shape().compute_local_aabb();
                let size = all.extents() / CELLS as f32;
                let mut every = Vec::with_capacity(CELLS * CELLS * CELLS);
                for i in 0..CELLS {
                    for j in 0..CELLS {
                        for l in 0..CELLS {
                            every.push(all.mins + Vector::new(size.x * (i as f32 + 0.5), size.y * (j as f32 + 0.5), size.z * (l as f32 + 0.5)));
                        }
                    }
                }
                let within: Vec<Vector> = every.iter().copied().filter(|p| c.shape().contains_local_point(*p)).collect();
                // A thing of thin rods has no middle in it: its box will do.
                let cells = if within.len() < 8 { every } else { within };
                // A frame of tubes (a bicycle) lets most of the water through: no more meets it than a lump of its own stuff three times as wide would.
                let (side, mut edge) = (all.extents(), 1.0f32);
                for _ in 0..24 {
                    edge -= (edge * edge * edge - volume) / (3.0 * edge * edge).max(1e-6); // the cube root, the same on every machine
                }
                let across = ((side.x * side.y + side.y * side.z + side.z * side.x) / 3.0).min(3.0 * edge * edge);
                k.water = Some(Water { cells, size, level, volume, across, flow });
                Some(1.0)
            }
            _ => None,
        }
    }
    fn ground(&mut self, s: SharedShape, x: f64, y: f64, z: f64, rub: f32, bounce: f32) -> Option<f64> {
        if self.p.bodies.is_empty() && self.grounds.0.iter().all(|g| g.is_none()) {
            self.count_from(x.round(), z.round());
        }
        let hooks = if s.as_heightfield().is_some() { ActiveHooks::MODIFY_SOLVER_CONTACTS } else { ActiveHooks::empty() };
        let c = ColliderBuilder::new(s).active_hooks(hooks).position(Pose::from_translation(self.near(x, y, z))).friction(rub).restitution(bounce);
        let c = c.friction_combine_rule(CoefficientCombineRule::Min).restitution_combine_rule(CoefficientCombineRule::Multiply);
        let h = self.p.insert_collider(c, None);
        Some(self.grounds.put(h) as f64)
    }
    fn moves(&self) -> bool {
        self.p.islands.active_bodies().any(|h| self.p.bodies.get(h).is_some_and(|b| b.is_dynamic() && !b.is_sleeping()))
    }
    /// What rolls is held back by its weight on the ground: without it a can or a ball rolls down the least slope for ever. (The library knows
    /// friction of sliding only.)
    fn hold_back(&mut self) {
        for k in self.bodies.0.iter().flatten() {
            if k.roll <= 0.0 {
                continue;
            }
            let Some(b) = self.p.bodies.get(k.body) else { continue };
            if b.is_sleeping() || !b.is_dynamic() {
                continue;
            }
            let touches = b.colliders().iter().any(|c| self.p.narrow_phase.contact_pairs_with(*c).any(|p| p.has_any_active_contact()));
            let w = b.angvel();
            let n = w.length();
            if !touches || n < 1e-4 {
                continue;
            }
            // Slowed as a wheel is: speed along the ground by roll · g, and the spin with it.
            let less = (k.roll * 9.81 * STEP / k.r.max(0.02)).min(n);
            let (w, v) = (w * (1.0 - less / n), b.linvel());
            let flat = (v.x * v.x + v.z * v.z).sqrt();
            let keep = if flat > 1e-4 { 1.0 - (k.roll * 9.81 * STEP).min(flat) / flat } else { 1.0 };
            let v = Vector::new(v.x * keep, v.y, v.z * keep);
            if let Some(b) = self.p.bodies.get_mut(k.body) {
                b.set_angvel(w, false);
                b.set_linvel(v, false);
            }
        }
    }
    /// What is in the water: lifted by the part of it that is under, and slowed.
    fn swim(&mut self) {
        for k in self.bodies.0.iter().flatten() {
            let Some(w) = &k.water else { continue };
            let Some(b) = self.p.bodies.get_mut(k.body) else { continue };
            if b.is_sleeping() || !b.is_dynamic() {
                continue;
            }
            // Before its first step a body has no mass yet: the drag of one put into the world in the water was without end, and it stood still.
            if b.mass() <= 0.0 {
                b.recompute_mass_properties_from_colliders(&self.p.colliders);
            }
            let (pose, com, v, spin) = (*b.position(), b.center_of_mass(), b.linvel(), b.angvel());
            let up = pose.rotation.inverse() * Vector::Y;
            let high = (up.x * w.size.x).abs() + (up.y * w.size.y).abs() + (up.z * w.size.z).abs(); // of a cell as it is turned
            let n = w.cells.len() as f32;
            let share = b.mass() / n;
            let (lift, drag) = (WATER * 9.81 * w.volume / n * STEP, 0.5 * WATER * DRAG * w.across / b.mass());
            let (mut push, mut turn) = (Vector::ZERO, Vector::ZERO);
            for c in &w.cells {
                let at = pose * *c;
                let under = ((w.level - at.y) / high.max(1e-3) + 0.5).clamp(0.0, 1.0);
                if under <= 0.0 {
                    continue;
                }
                let r = at - com;
                let goes = v + spin.cross(r) - w.flow;
                let slow = (CALM + drag * goes.length()) * under * STEP;
                // Never more than stops it, however fast it came.
                let mut j = goes * (-share * slow / (1.0 + slow));
                j.y += lift * under;
                push += j;
                turn += r.cross(j);
            }
            if push != Vector::ZERO {
                b.apply_impulse(push, false);
                b.apply_torque_impulse(turn, false);
            }
        }
    }
    /// `n` steps of 1/60 s. Nothing at all is done while everything rests. Answers how many rows `out` has.
    pub fn step(&mut self, n: u32) -> usize {
        self.out.clear();
        self.hits.clear();
        for _ in 0..n {
            if !self.stirred && !self.moves() {
                break;
            }
            self.stirred = false;
            self.swim();
            self.p.step_with_events(&Seams, &self.heard);
            self.hold_back();
        }
        let [ox, oz] = self.origin;
        for (id, k) in self.bodies.0.iter_mut().enumerate() {
            let Some(k) = k else { continue };
            let Some(b) = self.p.bodies.get(k.body) else { continue };
            let moves = !b.is_sleeping() && b.is_dynamic();
            if !moves && !k.told {
                continue;
            }
            k.told = moves;
            let (t, r, v, w) = (b.translation(), b.rotation(), b.linvel(), b.angvel());
            self.out.extend([id as f64, t.x as f64 + ox, t.y as f64, t.z as f64 + oz, r.x as f64, r.y as f64, r.z as f64, r.w as f64]);
            self.out.extend([v.x, v.y, v.z, w.x, w.y, w.z].map(|n| n as f64));
            self.out.push(if moves { 0.0 } else { 1.0 });
        }
        let of = |h: ColliderHandle| {
            let b = self.p.colliders.get(h).and_then(|c| c.parent()).and_then(|b| self.p.bodies.get(b));
            b.map_or(-1.0, |b| b.user_data as f64)
        };
        for (a, b, j, at) in self.heard.0.lock().unwrap().drain(..) {
            let (a, b) = (of(a), of(b));
            let (a, b) = if a < 0.0 { (b, a) } else { (a, b) };
            self.hits.extend([a, b, j as f64, at.x as f64 + ox, at.y as f64, at.z as f64 + oz]);
        }
        self.out.len() / ROW
    }
}
