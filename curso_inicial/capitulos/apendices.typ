#import "../estilos.typ": *

#heading(level: 1, numbering: none)[Apéndices]

== Apéndice A: Palabras clave de Rust (Edición 2024)

=== Palabras clave activas

`as`, `async`, `await`, `break`, `const`, `continue`, `crate`, `dyn`, `else`, `enum`, `extern`, `false`, `fn`, `for`, `gen` *(nueva en 2024)*, `if`, `impl`, `in`, `let`, `loop`, `match`, `mod`, `move`, `mut`, `pub`, `ref`, `return`, `self`, `Self`, `static`, `struct`, `super`, `trait`, `true`, `type`, `unsafe`, `use`, `where`, `while`.

=== Palabras clave reservadas para uso futuro

`abstract`, `become`, `box`, `do`, `final`, `macro`, `override`, `priv`, `try`, `typeof`, `unsized`, `virtual`, `yield`.

Si necesitas usar una palabra clave como identificador (por ejemplo, al interoperar con código C o con una edición anterior), utiliza un *identificador crudo* con el prefijo `r#`, como `r#match` o `r#gen`.

== Apéndice B: Operadores y símbolos frecuentes

#table(
  columns: (auto, 1fr, auto),
  table.header([Símbolo], [Significado principal], [Ejemplo]),
  [`&` / `&mut`], [Referencia inmutable / referencia mutable (préstamo)], [`&x`, `&mut v`],
  [`*`], [Desreferenciación o multiplicación], [`*r += 1`],
  [`?`], [Propagación de errores (`Result` / `Option`)], [`File::open(p)?`],
  [`::`], [Separador de ruta de módulos, tipos o funciones asociadas], [`String::from`],
  [`::<T>`], [Sintaxis *turbofish* para especificar genéricos en expresiones], [`"42".parse::<u32>()`],
  [`->` / `=>`], [Tipo de retorno de función / brazo de `match`], [`fn f() -> i32`],
  [`..` / `..=`], [Rango exclusivo / inclusivo, o resto de campos en patrones], [`1..=10`, `Punto { x, .. }`],
  [`'a`], [Parámetro de *lifetime* o etiqueta de bucle], [`&'a str`, `'ext: loop`],
  [`#[...]` / `#![...]`], [Atributo externo (sobre el siguiente ítem) / interno (sobre el contenedor)], [`#[derive(Debug)]`],
)

== Apéndice C: Traits derivables de la biblioteca estándar

Con `#[derive(...)]` el compilador genera automáticamente implementaciones estándar para tus `struct` y `enum`:

- *`Debug`:* formato de depuración (`{:?}`, `{:#?}`, `dbg!`).
- *`PartialEq` y `Eq`:* comparación de igualdad (`==`, `!=`). `Eq` requiere equivalencia reflexiva (por eso `f64` solo implementa `PartialEq`, debido a `NaN`).
- *`PartialOrd` y `Ord`:* ordenación (`<`, `<=`, `>`, `>=`, `.sort()`).
- *`Clone` y `Copy`:* duplicación explícita (`.clone()`) y copia implícita bit a bit para tipos puramente en el *stack*.
- *`Hash`:* permite usar el tipo como clave en `HashMap` y `HashSet`.
- *`Default`:* proporciona un valor por defecto mediante `T::default()`.

== Apéndice D: Herramientas esenciales del ecosistema

#table(
  columns: (auto, 1fr),
  table.header([Herramienta], [Función]),
  [`rustfmt` (`cargo fmt`)], [Formateador oficial automático que garantiza un estilo homogéneo en todo el ecosistema Rust.],
  [`clippy` (`cargo clippy`)], [Analizador estático con cientos de reglas que detectan errores lógicos, código no idiomático y mejoras de rendimiento.],
  [`rust-analyzer`], [Servidor de lenguaje (LSP) para VS Code, Neovim, Zed y otros editores: autocompletado, tipos inferidos inline, refactorizaciones y diagnósticos instantáneos.],
  [`cargo doc`], [Genera documentación HTML navegable de tu proyecto y de todas sus dependencias.],
  [`Miri` / `cargo-audit`], [Miri detecta comportamiento indefinido en código `unsafe`; `cargo-audit` verifica vulnerabilidades conocidas en dependencias.],
)

== Apéndice E: Ediciones de Rust (2015, 2018, 2021 y 2024)

Las *ediciones* permiten que Rust evolucione introduciendo mejoras ergonómicas cada tres años *sin romper jamás la compatibilidad*: un crate en *Edition 2024* puede depender sin problemas de otro escrito en *Edition 2015*.

Principales hitos de *Rust Edition 2024* (Rust 1.85+):
- Captura precisa de lifetimes en `impl Trait` (`use<...>`).
- `unsafe extern { ... }` y `#[unsafe(no_mangle)]` obligatorios para marcar FFI y atributos no seguros.
- Palabra clave reservada `gen` para futuros generadores.
- Resolutor de Cargo versión 3 consciente de MSRV (`resolver = "3"`).
- Inclusión de `Future` e `IntoFuture` en el preludio estándar.

Para migrar un proyecto antiguo a la edición 2024 automáticamente, ejecuta `cargo fix --edition`.

== Apéndice F: Solucionario de Autoevaluaciones

=== Capítulo 1
+ Indica que `println!` es una *macro* (expandida en compilación), no una función normal.
+ `cargo check` analiza sintaxis, tipos y *borrow checking* sin generar código máquina ejecutable, por lo que es mucho más rápido que `cargo build`.
+ El perfil `release` activa optimizaciones intensivas de LLVM (`opt-level = 3`), que exigen más análisis al compilar pero eliminan comprobaciones redundantes y optimizan registros y bucles en ejecución.

=== Capítulo 3
+ *Sí compila* e imprime primero `3` (por el *shadowing* dentro del bloque interno) y después `1` (el `x` externo sigue intacto).
+ Porque `if` es una expresión y todas sus ramas deben evaluar al *mismo tipo* en tiempo de compilación (`i32` y `&str` son incompatibles).
+ El punto y coma final convierte `x + 1;` en una sentencia que devuelve `()`, contradiciendo el tipo de retorno declarado `-> i32`.

=== Capítulo 4
+ *Sí compila.* `r1` y `r2` toman préstamos inmutables (retiran `W` y `O` de `s`, pero permiten múltiples `R`). Tras `println!("{r1} y {r2}")`, ni `r1` ni `r2` vuelven a usarse (NLL), así que `s` recupera `W` y `O` antes de crear `let r3 = &mut s;`.
+ Falla *(b) `*r += 1;`*. Declarar `let mut r = &x;` otorga permiso `W` a la variable `r` (puedes reasignar a qué apunta: `r = &20`), pero `*r` solo tiene permiso `R` porque `&x` es una referencia inmutable.
+ `slice` mantiene un préstamo inmutable de `s` (retirando `W` y `O` de `s`), mientras que `s.clear()` exige permiso `W` (`&mut self`). Permitir `s.clear()` dejaría a `slice` apuntando a memoria liberada.

=== Capítulo 5
+ `nombre_usuario` es un `String` (no `Copy`), así que `..u1` lo mueve a `u2`. Los campos `activo` (`bool`), `inicios_sesion` (`u64`) y `correo` (que no se tomó de `u1`) siguen siendo accesibles en `u1`.
+ Cuando el método transforma el objeto en otro tipo (p. ej. `Borrador::solicitar_revision(self) -> PendienteRevision`), libera un recurso de forma explícita o evita que la instancia original vuelva a usarse.
+ *No compila.* `escalar(&mut self)` requiere permiso `W` sobre `rect`, pero `rect` se declaró sin `mut` (solo tiene permisos `R` y `O`).

=== Capítulo 6
+ El bloque `else` de `let...else` *debe divergir* (nunca puede continuar con la ejecución normal del ámbito): debe terminar en `return`, `break`, `continue` o `panic!`.
+ Tiene tipo `&String`, porque el `if let` hace *match* sobre `&mensaje` (`&Option<String>`), prestando el contenido sin moverlo.
+ Porque una variable de tipo `enum` debe reservar espacio fijo suficiente en el *stack* para alojar cualquiera de sus variantes en tiempo de ejecución, más el discriminante que indica qué variante está activa.

=== Capítulo 7
+ Como máximo *un* crate de librería (`src/lib.rs`) y *cualquier número* de crates binarios (`src/main.rs` y `src/bin/*.rs`).
+ *No.* Aunque `Cuenta` es `pub`, su campo `saldo` es privado por defecto; código externo solo podrá crear instancias a través de una función asociada pública (constructor) definida dentro del módulo `banco`.
+ `use` trae un nombre al ámbito local de forma privada; `pub use` además lo *re-exporta* como parte de tu API pública.

=== Capítulo 8
+ Porque `String` es UTF-8 de longitud variable (1 a 4 bytes por carácter): indexar por entero sería ambiguo (¿byte, escalar o grafema?) e impediría garantizar acceso $O(1)$ sobre caracteres.
+ Devuelve una referencia mutable `&mut V` al valor *ya existente* sin sobrescribirlo (solo inserta `0` si la clave no estaba presente).
+ `for x in v` consume `v` (mueve propiedad); `for x in &v` presta inmutablemente (`&T`); `for x in &mut v` presta mutablemente (`&mut T`).

=== Capítulo 9
+ Porque `fn main()` por defecto devuelve `()`, que no es `Result` ni `Option`. Se soluciona cambiando su firma a `fn main() -> Result<(), Box<dyn std::error::Error>>` y devolviendo `Ok(())` al final.
+ El operador `?` llama automáticamente a `From::from` sobre el error recibido, convirtiendo `io::Error` o `ParseIntError` en `MiError` sin código repetitivo siempre que implementes `From` para cada uno.
+ Porque si el supuesto invariante llega a romperse algún día, el mensaje de `expect` explica inmediatamente qué suposición falló, acelerando el diagnóstico.

=== Capítulo 10
+ Por las reglas 1 y 2 de *elisión de lifetimes*: existe un único parámetro de referencia de entrada (`s`), por lo que el compilador asigna automáticamente ese mismo lifetime al `&str` de salida.
+ Error de compilación: `-> impl Display` representa un *único tipo concreto oculto* elegido en compilación. Para devolver tipos distintos dinámicamente se usa `-> Box<dyn Display>`.
+ Porque ni `Display` (de `std::fmt`) ni `Vec<T>` (de `std::vec`) están definidos en tu crate local; permitirlo podría provocar implementaciones contradictorias entre crates distintos.

=== Capítulo 11
+ Hace que el módulo `tests` solo se compile al ejecutar `cargo test`, evitando tiempo de compilación extra y código muerto en `cargo build --release`.
+ Porque el módulo `tests` interno es un *módulo hijo* (tiene acceso a los ítems privados de su padre), mientras que `tests/integracion.rs` se compila como un *crate externo independiente*.
+ Verifica que el pánico se produjo por la *razón concreta esperada* (comprobando que el mensaje de pánico contiene esa subcadena) y no por un error accidental distinto.

=== Capítulo 13
+ Porque los iteradores en Rust son *perezosos* (*lazy*): `.map(...)` solo crea un adaptador que no se ejecuta hasta que lo consume un método como `.collect()`, `.sum()` o un bucle `for`.
+ Solo necesita `FnOnce`, porque si el `Option` es `None`, el closure se ejecuta como máximo *una única vez* para producir el valor alternativo.
+ Porque `Config::build` recibe la propiedad directa de las cadenas `String` que va produciendo `env::args()` mediante `args.next()`, en lugar de prestar un slice `&[String]`.

=== Capítulo 15
+ Para dejar visualmente claro al lector que no es una copia profunda costosa, sino únicamente un incremento atómico/entero barato del contador de referencias.
+ Compila sin errores, pero entra en *`panic!` en tiempo de ejecución* porque `RefCell<T>` impone la regla de un único préstamo mutable activo en ejecución.
+ Porque sus contadores internos no son atómicos ni sincronizados (no implementan `Send`/`Sync`). Sus equivalentes seguros para múltiples hilos son `Arc<T>` y `Mutex<T>` (o `RwLock<T>`).

=== Capítulo 16
+ Porque `Rc<T>` no implementa el trait `Send`: incrementar o decrementar su contador de referencias desde dos hilos a la vez provocaría una carrera de datos. Debe usarse `Arc<Mutex<i32>>`.
+ Porque `.lock()` devuelve un `MutexGuard<T>` que implementa `Drop`: en cuanto ese guardia sale de ámbito (por retorno normal o desenrollado por `panic!`), libera el candado automáticamente.
+ Un tipo `T` es `Sync` si y solo si `&T` es `Send` (es decir, si una referencia inmutable a `T` puede enviarse con seguridad a otro hilo).

=== Capítulo 17
+ El futuro se crea pero *no se ejecuta nunca* (los futuros en Rust son perezosos) y `rustc` emite una advertencia de futuro no utilizado.
+ Porque los futuros generados por `async` pueden contener referencias internas a sus propias variables locales (*autorreferenciales*); `Pin` impide que el futuro se mueva en memoria una vez iniciado el sondeo (*polling*), evitando punteros colgantes.
+ Un `Future` resuelve *un único valor* de forma asíncrona; un `Stream` produce *cero, uno o múltiples valores* secuencialmente a lo largo del tiempo.

=== Capítulo 18
+ Porque `Clone::clone(&self) -> Self` devuelve `Self` por valor y un *trait object* (`dyn Trait`) ha borrado el tamaño concreto de `Self` en tiempo de compilación (no es *dyn-compatible*).
+ Impide operaciones inválidas en *tiempo de compilación* (p. ej., leer el contenido de un borrador no publicado o editar un artículo ya enviado a revisión) en lugar de detectarlas en ejecución.
+ `Box<dyn Figura>`, porque necesitas *ambas* propiedades a la vez: extensibilidad por usuarios externos y colección heterogénea en un mismo lienzo.

=== Capítulo 19
+ Porque `Some(x)` es un patrón *refutable* y `let` exige un patrón *irrefutable*. En `let...else`, la rama divergente `else` maneja explícitamente el caso en que el patrón falle.
+ `Some(_)` *no mueve* el `String` dentro de `s` (puedes seguir usando `s` después); `Some(_v)` *sí vincula y mueve* el `String`, invalidando `s`.
+ Permite comprobar que un valor cumple un patrón (como un rango `1..=100`) y *al mismo tiempo* enlazar ese valor a una variable para usarlo en el brazo del `match`.

=== Capítulo 20
+ *No.* El *borrow checker* y el sistema de tipos siguen plenamente activos dentro de `unsafe`; únicamente se habilitan las cinco operaciones de bajo nivel documentadas.
+ Cuando conceptualmente solo tiene sentido *una única implementación* del trait para cada tipo (como `Item` en `Iterator`), evitando obligar al usuario a especificar el tipo en cada llamada.
+ Porque el tipo `!` nunca produce un valor en ejecución y puede coercionarse a cualquier tipo requerido por la expresión `match` completa (en este caso `u32`).
