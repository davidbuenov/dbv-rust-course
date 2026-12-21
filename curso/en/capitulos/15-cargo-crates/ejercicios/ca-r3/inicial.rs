fn compatible(instalada: (u32, u32, u32), requisito: (u32, u32)) -> bool {
    instalada.0 >= requisito.0 && instalada.1 >= requisito.1
}
