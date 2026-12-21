fn obtener(v: &[i32], i: usize) -> i32 {
    // SAFETY: ¿lo es? Nadie ha comprobado que `i` esté dentro del rango.
    unsafe { *v.get_unchecked(i) }
}
