//! The core as a part Node loads (`process.dlopen`): on the Xbox and in the apps. Without any binding library: Node's functions are
//! asked of the program that holds them (libnode.dll in our app, node.exe on a computer). JavaScript gets the same functions as from the
//! WebAssembly file, and `view(at, bytes)`: the core's own memory as an ArrayBuffer.
use std::ffi::{c_char, c_void};
type P = *mut c_void;

#[cfg(windows)]
unsafe fn find(name: &'static [u8]) -> P {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetModuleHandleW(n: *const u16) -> P;
        fn GetProcAddress(h: P, n: *const u8) -> P;
    }
    let lib: Vec<u16> = "libnode.dll\0".encode_utf16().collect();
    let own = GetModuleHandleW(lib.as_ptr());
    GetProcAddress(if own.is_null() { GetModuleHandleW(std::ptr::null()) } else { own }, name.as_ptr())
}
#[cfg(unix)]
unsafe fn find(name: &'static [u8]) -> P {
    extern "C" {
        fn dlsym(h: P, n: *const u8) -> P;
    }
    dlsym(std::ptr::null_mut(), name.as_ptr())
}

macro_rules! napi { ($($name:ident($($a:ty),*);)*) => {
    #[allow(non_snake_case)]
    struct Napi { $($name: unsafe extern "C" fn($($a),*) -> i32),* }
    impl Napi { unsafe fn get() -> Option<Self> { Some(Napi { $($name: {
        let p = find(concat!(stringify!($name), "\0").as_bytes());
        if p.is_null() { return None }
        std::mem::transmute::<P, unsafe extern "C" fn($($a),*) -> i32>(p)
    }),* }) } }
} }
napi! {
    napi_create_function(P, *const c_char, usize, Call, P, *mut P);
    napi_set_named_property(P, P, *const c_char, P);
    napi_get_cb_info(P, P, *mut usize, *mut P, *mut P, *mut P);
    napi_get_value_double(P, P, *mut f64);
    napi_create_double(P, f64, *mut P);
    napi_create_external_arraybuffer(P, P, usize, P, P, *mut P);
}
type Call = unsafe extern "C" fn(P, P) -> P;
static mut NAPI: Option<Napi> = None;
#[allow(static_mut_refs)]
unsafe fn napi() -> &'static Napi {
    NAPI.as_ref().unwrap_unchecked()
}

unsafe fn numbers(env: P, info: P) -> [f64; 6] {
    let (mut n, mut v, mut out) = (6, [std::ptr::null_mut(); 6], [0.0; 6]);
    (napi().napi_get_cb_info)(env, info, &mut n, v.as_mut_ptr(), std::ptr::null_mut(), std::ptr::null_mut());
    for i in 0..n.min(6) {
        (napi().napi_get_value_double)(env, v[i], &mut out[i]);
    }
    out
}
unsafe fn number(env: P, v: f64) -> P {
    let mut out = std::ptr::null_mut();
    (napi().napi_create_double)(env, v, &mut out);
    out
}
// Addresses fit a JavaScript number (below 2^53), so every argument is one.
macro_rules! face { ($($name:ident($a:ident) $body:expr;)*) => {
    $(unsafe extern "C" fn $name(env: P, info: P) -> P { let $a = numbers(env, info); number(env, $body) })*
    const FACE: &[(&[u8], Call)] = &[$((concat!(stringify!($name), "\0").as_bytes(), $name)),*];
} }
face! {
    tuum_face(_a) crate::tuum_face() as f64;
    tuum_room(a) crate::tuum_room(a[0] as usize) as usize as f64;
    tuum_free(a) { crate::tuum_free(a[0] as usize as *mut u32, a[1] as usize); 0.0 };
    field_new(_a) crate::field_new() as usize as f64;
    field_drop(a) { crate::field_drop(a[0] as usize as *mut _); 0.0 };
    field_add(a) crate::field_add(a[0] as usize as *mut _, a[1] as usize as *const f32, a[2] as usize) as f64;
    field_take(a) crate::field_take(a[0] as usize as *mut _, a[1] as u32) as f64;
    field_first(a) crate::field_first(a[0] as usize as *const _, a[1] as u32) as f64;
    field_size(a) crate::field_size(a[0] as usize as *const _) as f64;
    field_seen(a) crate::field_seen(a[0] as usize as *const _, a[1] as usize as *const f32, a[2] as usize as *const f32, a[3] as f32, a[4] as usize as *mut u32) as f64;
    scene_new(a) crate::scene_new(a[0] as usize) as usize as f64;
    scene_drop(a) { crate::scene_drop(a[0] as usize as *mut _); 0.0 };
    scene_at(a) crate::scene_at(a[0] as usize as *mut _, a[1] as u32) as usize as f64;
    scene_lay(a) { crate::scene_lay(a[0] as usize as *mut _, a[1] as usize); 0.0 };
    scene_walk(a) crate::scene_walk(a[0] as usize as *mut _) as f64;
    orders_new(_a) crate::orders_new() as usize as f64;
    orders_drop(a) { crate::orders_drop(a[0] as usize as *mut _); 0.0 };
    orders_add(a) crate::orders_add(a[0] as usize as *mut _, a[1] as usize as *const i32) as f64;
    orders_change(a) crate::orders_change(a[0] as usize as *mut _, a[1] as u32, a[2] as usize as *const i32) as f64;
    orders_draws(a) crate::orders_draws(a[0] as usize as *mut _, a[1] as u32, a[2] as u32, a[3] as u32, a[4] as u32) as f64;
    orders_take(a) crate::orders_take(a[0] as usize as *mut _, a[1] as u32) as f64;
    orders_choose(a) crate::orders_choose(a[0] as usize as *mut _, a[1] as usize as *const _, a[2] as usize as *const u8, a[3] as u32, a[4], a[5] as f32) as f64;
    orders_sort(a) crate::orders_sort(a[0] as usize as *mut _, a[1] as usize as *const _, a[2] as usize as *const u32, a[3] as usize, a[4] as u32, a[5] as usize as *const u8) as f64;
    orders_write(a) crate::orders_write(a[0] as usize as *mut _, a[1] as u32, a[2] as usize, a[3] as usize) as f64;
    orders_at(a) crate::orders_at(a[0] as usize as *const _, a[1] as u32) as usize as f64;
    orders_place(a) crate::orders_place(a[0] as usize as *const _, a[1] as usize as *const _, a[2] as usize as *mut _, a[3] as usize as *const u32, a[4] as usize) as f64;
    pages_new(a) crate::pages_new(a[0] as usize) as usize as f64;
    pages_drop(a) { crate::pages_drop(a[0] as usize as *mut _); 0.0 };
    pages_take(a) crate::pages_take(a[0] as usize as *mut _, a[1] as usize, a[2] as u32) as f64;
    pages_give(a) crate::pages_give(a[0] as usize as *mut _, a[1] as u32) as f64;
    pages_slot(a) crate::pages_slot(a[0] as usize as *const _, a[1] as u32, a[2] as u32) as f64;
    pages_put(a) crate::pages_put(a[0] as usize as *mut _, a[1] as u32, a[2] as usize, a[3] as usize as *const f32, a[4] as usize) as f64;
    pages_touch(a) { crate::pages_touch(a[0] as usize as *mut _, a[1] as u32); 0.0 };
    pages_flush(a) crate::pages_flush(a[0] as usize as *mut _) as f64;
    pages_ranges(a) crate::pages_ranges(a[0] as usize as *const _) as usize as f64;
    pages_base(a) crate::pages_base(a[0] as usize as *mut _, a[1] as u32) as usize as f64;
    join_new(_a) crate::join_new() as usize as f64;
    join_drop(a) { crate::join_drop(a[0] as usize as *mut _); 0.0 };
    join_shape(a) crate::join_shape(a[0] as usize as *mut _, a[1] as usize as *const u32, a[2] as usize) as f64;
    join_job(a) crate::join_job(a[0] as u32, a[1] as usize, a[2] as usize, a[3] as usize) as usize as f64;
    join_at(a) crate::join_at(a[0] as usize as *mut _, a[1] as u32) as usize as f64;
    join_size(a) crate::join_size(a[0] as usize as *const _, a[1] as u32) as f64;
    join_go(a) { crate::join_go(a[0] as usize as *const _, a[1] as usize as *mut _, a[2] as u32); 0.0 };
    join_ready(a) crate::join_ready(a[0] as usize as *mut _) as f64;
    join_free(a) { crate::join_free(a[0] as usize as *mut _); 0.0 };
}
unsafe extern "C" fn view(env: P, info: P) -> P {
    let a = numbers(env, info);
    let mut out = std::ptr::null_mut();
    (napi().napi_create_external_arraybuffer)(env, a[0] as usize as P, a[1] as usize, std::ptr::null_mut(), std::ptr::null_mut(), &mut out);
    out
}

/// # Safety
/// Called by Node.
#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(env: P, to: P) -> P {
    NAPI = Napi::get();
    #[allow(static_mut_refs)]
    if NAPI.is_none() {
        return to;
    }
    for (name, call) in FACE.iter().copied().chain([(&b"view\0"[..], view as Call)]) {
        let mut f = std::ptr::null_mut();
        (napi().napi_create_function)(env, name.as_ptr().cast(), name.len() - 1, call, std::ptr::null_mut(), &mut f);
        (napi().napi_set_named_property)(env, to, name.as_ptr().cast(), f);
    }
    to
}
#[no_mangle]
pub extern "C" fn node_api_module_get_api_version_v1() -> i32 {
    8
}
