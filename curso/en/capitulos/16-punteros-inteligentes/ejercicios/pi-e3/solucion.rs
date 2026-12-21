use std::rc::Rc;

fn dueños(r: &Rc<String>) -> usize {
    Rc::strong_count(r)
}
