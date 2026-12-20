#import "../estilos.typ": *

= Paquetes, Crates y Módulos

Cuando un programa crece más allá de un único archivo `main.rs`, necesitas dividir el código en unidades lógicas, controlar qué detalles son internos y qué API expones al exterior. Rust resuelve esto con su *sistema de módulos*.

== Paquetes y Crates

Conviene distinguir con claridad estos conceptos:

- *Crate:* la unidad mínima de compilación que analiza `rustc`. Puede ser un *crate binario* (ejecutable con `fn main()`, raíz en `src/main.rs`) o un *crate de librería* (código reutilizable sin `main`, raíz en `src/lib.rs`).
- *Paquete (*Package*):* uno o más crates gestionados por un mismo `Cargo.toml`. Un paquete puede contener *como máximo un crate de librería* y *cualquier número de crates binarios* (en `src/main.rs` y `src/bin/*.rs`).

== Árbol de módulos, rutas y privacidad

Los módulos organizan el código dentro de un crate formando un árbol cuya raíz se llama siempre `crate`. En Rust, *todo es privado por defecto*: el código padre no puede acceder a elementos privados de un módulo hijo, aunque los módulos hijos *sí* pueden acceder a los elementos de sus ancestros.

```rust
mod sala {
    pub mod recepcion {
        pub fn anadir_a_lista_espera() {}
        fn asignar_mesa() {} // Privada dentro de `recepcion`
    }
}

mod cocina {
    fn corregir_pedido() {
        cocinar_pedido();
        super::entregar_pedido(); // `super` sube un nivel al módulo padre
    }
    fn cocinar_pedido() {}
}

fn entregar_pedido() {}

pub fn comer_en_restaurante() {
    // Ruta absoluta desde la raíz del crate
    crate::sala::recepcion::anadir_a_lista_espera();
    // Ruta relativa desde el módulo actual
    sala::recepcion::anadir_a_lista_espera();
}
```

=== Privacidad en `struct` frente a `enum`

- Si marcas un `struct` como `pub`, sus *campos siguen siendo privados por defecto*; debes marcar `pub` cada campo que quieras exponer (lo que permite imponer invariantes mediante constructores).
- Si marcas un `enum` como `pub`, *todas sus variantes son públicas automáticamente*, ya que un `enum` rara vez es útil sin poder hacer `match` sobre sus variantes.

== Traer rutas al ámbito con `use`

La palabra clave `use` crea atajos dentro de un ámbito. Las convenciones idiomáticas de la comunidad Rust son:

- *Para funciones:* importa el *módulo padre* (`use crate::sala::recepcion; recepcion::anadir_a_lista_espera();`), para dejar claro que la función no está definida localmente.
- *Para `struct`, `enum` y otros elementos:* importa la ruta completa (`use std::collections::HashMap;`).
- *Alias con `as`:* resuelve colisiones de nombres (`use std::io::Result as IoResult;`).
- *Re-exportación con `pub use`:* expone una API pública más limpia que la jerarquía interna de módulos.
- *Rutas anidadas:* compacta importaciones repetitivas (`use std::io::{self, Write};`).

== Separar módulos en múltiples archivos

En lugar de escribir todos los módulos dentro de `src/lib.rs`, declara `mod sala;` en la raíz del crate y el compilador buscará automáticamente su contenido en:

```text
src/
├── lib.rs             # Contiene: mod sala;
├── sala.rs            # Contiene: pub mod recepcion;
└── sala/
    └── recepcion.rs   # Contiene: pub fn anadir_a_lista_espera() {}
```

#nota(titulo: "Estilo moderno de archivos frente a mod.rs")[
  Rust también soporta el estilo clásico `src/sala/mod.rs`, pero el estilo moderno (`src/sala.rs` junto a la carpeta `src/sala/`) evita tener decenas de pestañas llamadas `mod.rs` abiertas en tu editor. Nunca mezcles ambos para el mismo módulo.
]

#quiz(titulo: "Autoevaluación · Capítulo 7")[
  + ¿Cuántos crates de librería y cuántos crates binarios puede tener un mismo paquete de Cargo?
  + Si declaras `pub struct Cuenta { saldo: f64, pub titular: String }` en el módulo `banco`, ¿puede código externo construir `Cuenta { saldo: 100.0, titular: ... }` directamente? ¿Por qué?
  + ¿Qué diferencia hay entre `use crate::a::b;` y `pub use crate::a::b;`?
]
