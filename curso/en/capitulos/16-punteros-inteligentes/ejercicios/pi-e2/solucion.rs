use std::cell::RefCell;
use std::rc::Rc;

fn contador_compartido() -> (Rc<RefCell<u32>>, Rc<RefCell<u32>>) {
    let a = Rc::new(RefCell::new(0));
    let b = Rc::clone(&a);
    (a, b)
}
