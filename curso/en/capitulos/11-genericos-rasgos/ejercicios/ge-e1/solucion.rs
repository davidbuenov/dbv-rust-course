fn menor<T: PartialOrd + Copy>(v: &[T]) -> Option<T> {
    let mut it = v.iter();
    let mut m = *it.next()?;
    for &x in it {
        if x < m {
            m = x;
        }
    }
    Some(m)
}
