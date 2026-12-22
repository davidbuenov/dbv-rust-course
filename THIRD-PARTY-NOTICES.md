# Avisos de terceros

Este curso es © 2026 David Bueno Vallejo y se distribuye con licencia MIT (ver [`LICENSE`](./LICENSE)).

Parte del contenido es una **adaptación libre** de otros trabajos: está reescrito en español, con ejercicios propios y ejemplos propios o reescritos, pero sigue sus temas y, en algunos casos, ejemplos conocidos (por ejemplo, los proyectos del libro). Sus licencias exigen conservar el aviso de copyright y el texto de la licencia, que se reproducen aquí. Dentro de cada capítulo, la línea «Adaptado de…» indica de qué fuente procede.

Las licencias de este fichero son las de los trabajos originales, no la del curso.

## 1. The Rust Programming Language (y su edición experimental de Brown University)

- Libro: <https://doc.rust-lang.org/book/> · Autoría: Steve Klabnik, Carol Nichols, Chris Krycho y la comunidad Rust.
- Edición experimental: <https://rust-book.cs.brown.edu/> · Autoría: Cognitive Engineering Lab, Brown University (de ella proviene el modelo de permisos R / W / O del capítulo 4).
- Licencia: Apache-2.0 o MIT, a elección. Este curso las usa bajo **MIT**. Ambos repositorios traen el mismo aviso.
- Capítulos afectados: los que llevan la atribución `rust-book` o `brown`.

```
Copyright (c) 2010 The Rust Project Developers

Permission is hereby granted, free of charge, to any
person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the
Software without restriction, including without
limitation the rights to use, copy, modify, merge,
publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software
is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice
shall be included in all copies or substantial portions
of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED
TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT
SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR
IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```

## 2. Aquascope

- <https://github.com/cognitive-engineering-lab/aquascope> · Cognitive Engineering Lab, Brown University.
- Licencia MIT. Es una inspiración para los diagramas de memoria del capítulo 4; los diagramas del curso están dibujados con Typst.

```
MIT License

Copyright (c) 2022 Gavin Gray

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 3. CodeMirror 6 y Lezer (editor de código)

Incluidos en `src/vendor/editor.js`. Sus autores son Marijn Haverbeke y colaboradores; licencia MIT.

```
MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

```
MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

(El resto de los paquetes `@codemirror/*` y `@lezer/*` incluidos usan el mismo texto de licencia, con el mismo autor.)

## 4. Inter (tipografía de los títulos de la teoría)

- <https://rsms.me/inter/> · © 2016 The Inter Project Authors.
- Licencia SIL Open Font License 1.1. El texto completo está en [`curso/comun/fuentes/Inter-OFL.txt`](./curso/comun/fuentes/Inter-OFL.txt), junto a los ficheros de la fuente.

## 5. three.js (motor 3D de los personajes)

- <https://threejs.org/> · incluido en `src/vendor/personajes.js` (GLTFLoader incluido).

```text
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## 6. Profesor Rust y Baby Rust (personajes 3D)

- Modelos, esqueleto y animaciones generados por David Bueno Vallejo con [Tripo AI](https://www.tripo3d.ai/) bajo licencia Pro, que le cede el uso de lo generado. Se distribuyen con la licencia MIT del curso. Cómo se regeneran: [`docs/PERSONAJES.md`](./docs/PERSONAJES.md).
