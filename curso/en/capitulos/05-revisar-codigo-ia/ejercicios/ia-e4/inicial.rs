fn obtener(v: &[i32], i: usize) -> i32 {
    // SAFETY: is it? Nobody has checked that `i` is within range.
    unsafe { *v.get_unchecked(i) }
}
