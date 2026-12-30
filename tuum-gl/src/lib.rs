//! WGSL to GLSL ES 3.00 for the game's own renderer on WebGL2 (docs/own-gl.md), by naga, the translator of wgpu; what wgpu-hal's gles backend asks of
//! it is asked here too. The answer is text: first what the shader reads, a line each, then an empty line and the GLSL.
//!   u <group> <binding> <name of the uniform block>
//!   t <group> <binding> <binding of its sampler, or -> <name of the sampler uniform>
use naga::back::glsl;
use naga::valid::{Capabilities, ValidationFlags, Validator};
use std::fmt::Write;

/// WebGL2 reads a depth picture without comparing as an ordinary one whose red is the depth, and naga writes no `textureLoad` of a depth. So those that
/// are only loaded become ordinary pictures. One with several samples a pixel cannot be read at all: gl-device.js gives the resolved one, whose
/// level 0 stands where the sample 0 is asked for.
pub fn plain_depths(source: &str) -> String {
    let mut text = source.to_string();
    for kind in ["texture_depth_multisampled_2d", "texture_depth_2d"] {
        let mut from = 0;
        while let Some(found) = text[from..].find(kind) {
            let at = from + found;
            from = at + kind.len();
            let Some(name) = declared(&text[..at]) else { continue };
            let load = format!("textureLoad({name},");
            if !text.contains(&load) { continue }
            text.replace_range(at..at + kind.len(), "texture_2d<f32>");
            let mut next = 0;
            while let Some(found) = text[next..].find(&load) {
                let open = next + found + "textureLoad".len();
                let end = closing(&text, open);
                text.insert_str(end + 1, ".x");
                next = open; // (a load may stand within another's place)
            }
            from = 0;
        }
    }
    text
}
/// The name before a type: `var <name>:` or `var <name> : `.
fn declared(before: &str) -> Option<String> {
    let s = before.trim_end().strip_suffix(':')?.trim_end();
    let at = s.rfind(|c: char| !(c.is_alphanumeric() || c == '_'))?;
    if !s[..at + 1].trim_end().ends_with("var") { return None }
    Some(s[at + 1..].to_string())
}
/// Where the bracket opened at `open` closes.
fn closing(text: &str, open: usize) -> usize {
    let mut deep = 0;
    for (i, c) in text.bytes().enumerate().skip(open) {
        if c == b'(' { deep += 1 }
        if c == b')' { deep -= 1; if deep == 0 { return i } }
    }
    text.len() - 1
}

/// `strict`: everything naga can check of the text is checked (the tests); a player's browser gets texts that were.
pub fn translate(source: &str, vertex: bool, entry: &str, strict: bool) -> Result<String, String> {
    let source = plain_depths(source);
    let module = naga::front::wgsl::parse_str(&source).map_err(|e| e.emit_to_string(&source))?;
    let flags = if strict { ValidationFlags::all() } else { ValidationFlags::empty() };
    let info = Validator::new(flags, Capabilities::empty()).validate(&module).map_err(|e| e.emit_to_string(&source))?;
    let options = glsl::Options {
        version: glsl::Version::Embedded { version: 300, is_webgl: true },
        // Rows from the top down and a depth of 0..1, as WebGPU has them: the last copy to the canvas turns the picture over.
        writer_flags: glsl::WriterFlags::ADJUST_COORDINATE_SPACE,
        ..Default::default()
    };
    let stage = if vertex { naga::ShaderStage::Vertex } else { naga::ShaderStage::Fragment };
    let pipeline = glsl::PipelineOptions { shader_stage: stage, entry_point: entry.to_string(), multiview: None };
    let mut out = String::new();
    let seen = glsl::Writer::new(&mut out, &module, &info, &options, &pipeline, naga::proc::BoundsCheckPolicies::default())
        .and_then(|mut w| w.write()).map_err(|e| e.to_string())?;
    let place = |h: naga::Handle<naga::GlobalVariable>| module.global_variables[h].binding.map_or((0, 0), |b| (b.group, b.binding));
    let mut lines = Vec::new();
    for (h, name) in &seen.uniforms {
        let (g, b) = place(*h);
        lines.push(format!("u {g} {b} {name}"));
    }
    for (name, t) in &seen.texture_mapping {
        let (g, b) = place(t.texture);
        let s = t.sampler.map_or("-".to_string(), |s| place(s).1.to_string());
        lines.push(format!("t {g} {b} {s} {name}"));
    }
    lines.sort();
    let mut all = String::with_capacity(out.len() + 256);
    for l in lines { let _ = writeln!(all, "{l}"); }
    all.push('\n');
    all.push_str(&out);
    Ok(all)
}

// ---- the door to the scripts ----
// A room of the caller's text, the answer's place and length after it. 1: well, 0: the answer is what is wrong.
static mut ANSWER: Vec<u8> = Vec::new();

/// # Safety
/// The room is given back by `gl_translate`.
#[no_mangle]
pub extern "C" fn gl_room(n: usize) -> *mut u8 {
    let mut v = Vec::<u8>::with_capacity(n);
    let p = v.as_mut_ptr();
    std::mem::forget(v);
    p
}
/// # Safety
/// `at` is a room of `gl_room(n)` filled with `n` bytes of UTF-8. flags: 1 the corners' shader (else the pixels'), 2 strict.
#[no_mangle]
pub unsafe extern "C" fn gl_translate(at: *mut u8, n: usize, flags: u32) -> u32 {
    let source = String::from_utf8_unchecked(Vec::from_raw_parts(at, n, n));
    // Its first line is the name of the function the stage begins with.
    let (entry, source) = source.split_once('\n').unwrap_or(("main", &source));
    let (ok, text) = match translate(source, flags & 1 != 0, entry, flags & 2 != 0) { Ok(t) => (1, t), Err(t) => (0, t) };
    *std::ptr::addr_of_mut!(ANSWER) = text.into_bytes();
    ok
}
#[no_mangle]
pub extern "C" fn gl_answer() -> *const u8 { unsafe { (*std::ptr::addr_of!(ANSWER)).as_ptr() } }
#[no_mangle]
pub extern "C" fn gl_answer_length() -> usize { unsafe { (*std::ptr::addr_of!(ANSWER)).len() } }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn a_loaded_depth_is_an_ordinary_picture() {
        let t = plain_depths("@group(1) @binding(0) var t_a:texture_depth_multisampled_2d;\nvar t_b:texture_depth_2d;fn f()->f32{return textureLoad(t_a,p(g(1),textureDimensions(t_a)),0)+textureSampleCompareLevel(t_b,s,uv,1.);}");
        assert!(t.contains("var t_a:texture_2d<f32>;"));
        assert!(t.contains("textureLoad(t_a,p(g(1),textureDimensions(t_a)),0).x+"));
        assert!(t.contains("var t_b:texture_depth_2d;"));
    }
    #[test]
    fn names_and_places() {
        let t = translate("@group(0) @binding(1) var<uniform> c:array<vec4<f32>,4>;@group(1) @binding(2) var t:texture_2d<f32>;@group(1) @binding(3) var s:sampler;@group(1) @binding(4) var d:texture_depth_2d;
@fragment fn main(@builtin(position) p:vec4<f32>)->@location(0) vec4<f32>{return textureSample(t,s,p.xy)*c[1]+textureLoad(d,vec2<i32>(p.xy),0);}", false, "main", true).unwrap();
        let head: Vec<&str> = t.split("\n\n").next().unwrap().lines().collect();
        assert_eq!(head.len(), 3);
        assert!(head[0].starts_with("t 1 2 3 "));
        assert!(head[1].starts_with("t 1 4 - "));
        assert!(head[2].starts_with("u 0 1 "));
        assert!(t.contains("#version 300 es"));
    }
}
