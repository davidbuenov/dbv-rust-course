// =============================================================================
// dbv-rust-course — Guion de los personajes: qué hacen y qué dicen en cada evento
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Todo lo que dicen y hacen el Profesor Rust y Baby Rust está aquí, en un solo sitio, para que sea fácil añadir
// variaciones: por cada evento y personaje, una lista de animaciones (`clips`, nombres de los GLB) y otra de frases en
// cada idioma. `habla` es la probabilidad de que diga algo (1 = siempre, 0 = solo se mueve). El primer clip es el que
// se fotografía para el modo «fijos» (`npm run personajes:fotos`). Al elegir se evitan las últimas que salieron.
//
// Personalidades (REQ-39, REQ-42):
//   · Profesor Rust: robot viejo y oxidado, sabio, de humor seco y cariño de padre. Es JUSTO: exige, pero nunca
//     humilla al alumno; cuando falla, le anima y le dice dónde mirar.
//   · Baby Rust: su hijo pequeño, pícaro y un poco malvado. Se ríe de los fallos del alumno, presume de saber más que
//     él (y que su padre) y le pica, siempre en broma y sin insultos de verdad. Cuando acierta, se lo reconoce a
//     regañadientes.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVGuion`.
//
// @spec REQ-39

(function () {
  'use strict';

  const GUION = {
    bienvenida: {
      rust: {
        clips: ['greet_01', 'greet_02', 'wave_goodbye_01', 'bow'],
        habla: 1,
        es: [
          'Clanc. Otra vez tú. Bueno, pasa: hoy toca aprender algo, aunque me crujan las articulaciones.',
          'Bienvenido de nuevo. El compilador y yo te estábamos esperando; él, con menos paciencia.',
          'Siéntate. Hoy vamos despacio, que las prisas oxidan más que la lluvia.',
          'Ah, has vuelto. Eso ya es la mitad del trabajo. La otra mitad es leer los errores.',
          'Buenas. Prepárate un café; yo me engraso las bisagras y empezamos.',
          'Aquí estamos otra vez. Si algo no compila hoy, lo arreglamos juntos.',
          'Bienvenido. Cada valor tiene un dueño, y hoy el dueño de esta clase eres tú.',
          'Hola. He pasado la noche ordenando préstamos y referencias. Todas en su sitio.',
          'Adelante. Sin prisa y sin miedo: el compilador regaña, pero no muerde.',
          'Me alegro de verte. Hoy el borrow checker está de buen humor. Creo.',
        ],
        en: [
          'Clank. You again. Well, come in: today we learn something, even if my joints creak.',
          'Welcome back. The compiler and I were waiting for you; it with less patience.',
          'Sit down. Today we go slowly: hurrying rusts you faster than rain.',
          'Ah, you came back. That is half the work. The other half is reading the errors.',
          'Hello. Make yourself a coffee; I will oil my hinges and we start.',
          'Here we are again. If something does not compile today, we fix it together.',
          'Welcome. Every value has an owner, and today the owner of this lesson is you.',
          'Hi. I spent the night tidying borrows and references. All in their place.',
          'Go ahead. No rush and no fear: the compiler scolds, but it does not bite.',
          'Good to see you. The borrow checker is in a good mood today. I think.',
        ],
      },
      baby: {
        clips: ['wave_goodbye_01', 'greet_01', 'jump', 'heart_pose'],
        habla: 0.6,
        es: [
          '¡Hala, el humano ha vuelto! A ver cuánto duras hoy.',
          'Papá, ¿otra vez este? Yo ya me sé todo el capítulo.',
          'Hola. Te aviso: hoy voy a contar tus fallos. Llevo una libreta.',
          '¡Bieeen! Alguien que compila peor que yo.',
          'Yo con tu edad ya sabía lo que era un préstamo. Bueno, yo nací sabiéndolo.',
          'Hoy te gano. Bueno, te gano todos los días, pero hoy más.',
          'Mi padre dice que sea amable contigo. Lo intentaré. Un poco.',
          '¿Has traído bytes? Los robots pequeños también tenemos hambre.',
        ],
        en: [
          'Whoa, the human is back! Let us see how long you last today.',
          'Dad, this one again? I already know the whole chapter.',
          'Hi. Fair warning: today I am counting your mistakes. I have a notebook.',
          'Yay! Someone who compiles worse than me.',
          'At your age I already knew what a borrow was. Well, I was born knowing it.',
          'I am beating you today. Well, I beat you every day, but more today.',
          'My dad says I should be nice to you. I will try. A little.',
          'Did you bring bytes? Little robots get hungry too.',
        ],
      },
    },

    'reto-correcto': {
      baby: {
        clips: ['cheer', 'clap', 'jump', 'victory_celebration', 'flip'],
        habla: 1,
        es: [
          'Vale, esa la has acertado. Seguro que ha sido suerte.',
          'Hmm. Correcta. Pero yo la habría contestado más rápido.',
          '¡Bien! ¿Me enseñas cómo? No, mejor no, que ya lo sé.',
          'Acertaste. Apúntalo, que no pasa todos los días.',
          'Pse. Hasta un reloj parado acierta dos veces al día.',
          '¡Toma! Bueno, vale, te lo reconozco: bien hecho.',
          'Correcto… Papá, ¿le has soplado tú la respuesta?',
          'Has acertado. No te acostumbres, que la siguiente es más difícil.',
          'Eso ha estado bien. Casi tan bien como lo haría yo.',
          'Grrr. Correcta. Tacho una página de mi libreta de fallos.',
        ],
        en: [
          'Fine, you got that one. Must have been luck.',
          'Hmm. Correct. But I would have answered faster.',
          'Nice! Will you teach me how? No, never mind, I already know.',
          'You got it. Write it down, it does not happen every day.',
          'Meh. Even a stopped clock is right twice a day.',
          'Yes! Okay, okay, I admit it: well done.',
          'Correct… Dad, did you whisper the answer?',
          'You got it right. Do not get used to it, the next one is harder.',
          'That was good. Almost as good as I would do it.',
          'Grrr. Correct. I am crossing out a page of my mistakes notebook.',
        ],
      },
      rust: {
        clips: ['agree', 'clap', 'standing_relax', 'cheer'],
        habla: 0.4,
        es: [
          'Exacto. Y lo importante es que sabes por qué.',
          'Bien razonado. Así se piensa en Rust.',
          'Correcto. El compilador estaría orgulloso, a su manera seca.',
          'Eso es. Ni una tuerca fuera de su sitio.',
          'Bien. Sigue así y pronto me jubilo.',
          'Muy bien. Y no le hagas caso al pequeño: está celoso.',
        ],
        en: [
          'Exactly. And what matters is that you know why.',
          'Well reasoned. That is how you think in Rust.',
          'Correct. The compiler would be proud, in its dry way.',
          'That is it. Not a single bolt out of place.',
          'Good. Keep this up and I can retire soon.',
          'Very good. And ignore the little one: he is jealous.',
        ],
      },
    },

    'reto-incorrecto': {
      rust: {
        clips: ['fold_arms', 'scratch', 'look_around', 'wait'],
        habla: 1,
        es: [
          'No pasa nada. Equivocarse aquí es mucho más barato que en producción.',
          'Casi. Vuelve a leer el código despacio: la pista suele estar en quién es el dueño.',
          'Esa no es. Mira la explicación con calma; los errores enseñan más que los aciertos.',
          'Fallar es parte del oficio. Yo me he oxidado mil veces y aquí sigo.',
          'No es esa, pero vas por buen camino. Pide una pista si la necesitas.',
          'Tranquilo. Este reto engaña a mucha gente que viene de otros lenguajes.',
          'Error honesto. Repasa la regla y vuelve a intentarlo; yo te espero.',
          'Mmm, no. Piensa qué haría el compilador, no qué harías tú en otro lenguaje.',
          'Respira. Nadie aprende Rust a la primera, ni siquiera yo.',
          'No le hagas caso al pequeño. Mañana este reto vuelve al repaso y lo bordas.',
        ],
        en: [
          'No problem. Making mistakes here is much cheaper than in production.',
          'Almost. Read the code again slowly: the clue is usually who the owner is.',
          'Not that one. Read the explanation calmly; mistakes teach more than right answers.',
          'Failing is part of the job. I have rusted a thousand times and here I am.',
          'Not that one, but you are on the right track. Ask for a hint if you need it.',
          'Easy. This challenge fools many people who come from other languages.',
          'An honest mistake. Review the rule and try again; I will wait.',
          'Hmm, no. Think about what the compiler would do, not what you would do in another language.',
          'Breathe. Nobody learns Rust on the first try, not even me.',
          'Ignore the little one. Tomorrow this challenge comes back for review and you will nail it.',
        ],
      },
      baby: {
        clips: ['laugh_01', 'laugh_01', 'laugh_01', 'clap', 'freaky', 'dance_03'],
        habla: 1,
        es: [
          '¡Jajaja! ¿Cómo va a ser esa la respuesta?',
          '¡Ja! Qué torpe. Si quieres te enseño yo, que programo Rust mejor que tú.',
          'Jijiji… Papá, ¿has visto? ¡Ha fallado!',
          '¿Esa? ¿En serio? Hasta mi padre lo sabía, y eso que está oxidado.',
          'Ay, ay, ay… Apunto uno más en mi libreta de fallos.',
          '¡Jaja! Si el borrow checker tuviera cara, se estaría riendo. Como yo.',
          'Uy, casi. Bueno, no. Ni casi.',
          '¿Quieres que te lo explique despacito? Muy despacito.',
          '¡Fallo! ¡Fallo! Hoy es mi día favorito.',
          'Tranqui, a mí también me pasaba. Cuando tenía cero días.',
          'Jajaja. Vale, ya paro. No, mentira, no paro.',
          'Yo esa la acerté con los ojos cerrados. Y eso que no tengo párpados.',
          'Mi padre es muy torpe, pero tú… tú le ganas.',
          '¿Seguro que no vienes de JavaScript? Jijiji.',
        ],
        en: [
          'Hahaha! How could that be the answer?',
          'Ha! So clumsy. I can teach you if you want, I write Rust better than you.',
          'Hee hee… Dad, did you see that? Wrong!',
          'That one? Really? Even my dad knew it, and he is all rusty.',
          'Oh dear… One more for my mistakes notebook.',
          'Haha! If the borrow checker had a face, it would be laughing. Like me.',
          'Ooh, close. Well, no. Not even close.',
          'Want me to explain it slowly? Very slowly.',
          'Wrong! Wrong! Today is my favourite day.',
          'Relax, that used to happen to me too. When I was zero days old.',
          'Hahaha. Okay, I will stop. No, just kidding, I will not.',
          'I got that one with my eyes closed. And I do not even have eyelids.',
          'My dad is very clumsy, but you… you beat him.',
          'Are you sure you do not come from JavaScript? Hee hee.',
        ],
      },
    },

    resuelto: {
      rust: {
        clips: ['clap', 'cheer', 'victory_celebration', 'agree'],
        habla: 1,
        es: [
          'Tests en verde. Eso no es suerte: es trabajo.',
          'Resuelto. Guárdate esa sensación; la vas a necesitar en el próximo.',
          'Muy bien. El compilador y los tests están de acuerdo, y yo también.',
          'Así se hace. Si quieres, mira con clippy si se puede escribir más idiomático.',
          'Bravo. Hasta me han dejado de crujir las rodillas.',
          'Hecho y bien hecho. Pasemos al siguiente.',
          'Todos los tests pasan. En Rust, eso es una pequeña victoria.',
          'Excelente. Compara tu solución con la del curso, por curiosidad.',
        ],
        en: [
          'Tests are green. That is not luck: that is work.',
          'Solved. Keep that feeling; you will need it for the next one.',
          'Very good. The compiler and the tests agree, and so do I.',
          'That is how it is done. If you like, check with clippy whether it can be more idiomatic.',
          'Bravo. My knees even stopped creaking.',
          'Done, and well done. On to the next one.',
          'All tests pass. In Rust, that is a small victory.',
          'Excellent. Compare your solution with the course one, out of curiosity.',
        ],
      },
      baby: {
        clips: ['jump', 'cheer', 'flip', 'victory_celebration', 'heart_pose'],
        habla: 0.7,
        es: [
          '¡Lo ha resuelto! Bueno, yo lo habría hecho en la mitad de líneas.',
          'Vale, vale, todo en verde. No me lo puedo creer.',
          '¡Yuju! Ahora hazlo otra vez sin mirar, a ver.',
          'Papá, ¿le damos una medalla? Una pequeñita.',
          'Resuelto. Te dejo celebrarlo diez segundos. Nueve. Ocho…',
          'No está mal para un humano.',
          '¡Bieeen! ¿Ves como no era tan difícil? Para mí, desde luego, no.',
        ],
        en: [
          'Solved! Well, I would have done it in half the lines.',
          'Okay, okay, all green. I cannot believe it.',
          'Woohoo! Now do it again without looking.',
          'Dad, shall we give them a medal? A tiny one.',
          'Solved. You may celebrate for ten seconds. Nine. Eight…',
          'Not bad for a human.',
          'Yay! See, it was not that hard? Not for me, anyway.',
        ],
      },
    },

    fallo: {
      rust: {
        clips: ['complain_01', 'scratch', 'fold_arms', 'look_around'],
        habla: 1,
        es: [
          'Compila, pero algún test no está de acuerdo. Lee qué esperaba y qué obtuvo.',
          'Los tests son tus amigos: te dicen exactamente qué falta.',
          'Casi. Mira el primer test que falla; los demás suelen ir detrás.',
          'No pasa nada. Que compile ya es media batalla; ahora, la lógica.',
          'Fíjate en el assert: ahí está la diferencia entre lo que hace tu código y lo que debería.',
          'Un test en rojo no es un fracaso: es una pista con forma de aviso.',
          'Paso a paso. Cambia una cosa, ejecuta y mira qué cambia.',
        ],
        en: [
          'It compiles, but some test disagrees. Read what it expected and what it got.',
          'Tests are your friends: they tell you exactly what is missing.',
          'Almost. Look at the first failing test; the others usually follow it.',
          'No problem. Compiling is half the battle; now the logic.',
          'Look at the assert: that is the difference between what your code does and what it should do.',
          'A red test is not a failure: it is a hint shaped like a warning.',
          'Step by step. Change one thing, run it and see what changes.',
        ],
      },
      baby: {
        clips: ['laugh_01', 'laugh_01', 'frustrated_01', 'freaky', 'play_mobile_game'],
        habla: 0.8,
        es: [
          '¡Rojo! ¡Todo rojo! Qué color tan bonito.',
          'Jaja, compila pero no funciona. Clásico.',
          'Los tests te están diciendo que no. Yo también te digo que no.',
          '¿Quieres que lo arregle yo? Ah, no, que no me dejan tocar tu código.',
          'Mira, mira, el test ha puesto cara de pena.',
          'Uy. Yo de ti leería el mensaje. Yo no lo necesito, claro.',
          'Otro para mi libreta. Ya voy por la página dos.',
        ],
        en: [
          'Red! All red! What a lovely colour.',
          'Haha, it compiles but it does not work. Classic.',
          'The tests are telling you no. I am telling you no too.',
          'Want me to fix it? Oh, right, I am not allowed to touch your code.',
          'Look, look, the test is making a sad face.',
          'Ooh. I would read the message if I were you. I do not need to, of course.',
          'Another one for my notebook. I am on page two already.',
        ],
      },
    },

    'error-compilador': {
      rust: {
        clips: ['hit_to_head', 'scratch', 'complain_01', 'afraid'],
        habla: 1,
        es: [
          'El compilador habla claro; léelo despacio, que no es tu enemigo.',
          'Un error de compilación es un regalo: te avisa antes de que el fallo llegue a nadie.',
          '¿Ves el código del error, esa E y cuatro cifras? Púlsalo y te lo explico.',
          'Ay, mis tuercas. Tranquilo: el mensaje dice la línea y casi siempre el porqué.',
          'Rust no te deja hacer trampas. Eso, a la larga, te va a encantar.',
          'Lee la primera línea del error. Las demás suelen ser consecuencia.',
          'Esto le pasa a todo el mundo. A mí me pasaba antes de oxidarme.',
          'El borrow checker es estricto, pero justo. Como yo.',
        ],
        en: [
          'The compiler speaks clearly; read it slowly, it is not your enemy.',
          'A compile error is a gift: it warns you before the bug reaches anyone.',
          'See the error code, that E and four digits? Click it and I will explain it.',
          'Oh, my bolts. Easy: the message gives the line and almost always the reason.',
          'Rust does not let you cheat. In the long run, you will love that.',
          'Read the first line of the error. The rest usually follow from it.',
          'This happens to everyone. It happened to me before I got rusty.',
          'The borrow checker is strict, but fair. Like me.',
        ],
      },
      baby: {
        clips: ['laugh_01', 'afraid', 'hit_to_head', 'freaky'],
        habla: 0.8,
        es: [
          '¡Pum! ¡No compila! Jajaja.',
          'El compilador te ha dicho que no. Y él sabe mucho.',
          '¿Has visto cuánto texto rojo? Parece una novela.',
          'Error de compilación. Yo nunca tengo de esos. Bueno, casi nunca.',
          'Huy, huy… mi padre va a tener que engrasarse para explicarte esto.',
          'Shhh, papá, no le digas la respuesta, que es más divertido verlo sufrir.',
          '¿Le pido al compilador que te deje intentarlo otra vez? Jiji.',
        ],
        en: [
          'Boom! It does not compile! Hahaha.',
          'The compiler said no. And it knows a lot.',
          'Did you see all that red text? It looks like a novel.',
          'A compile error. I never get those. Well, hardly ever.',
          'Oh dear… my dad will need some oil to explain this one.',
          'Shhh, Dad, do not tell them the answer, it is more fun watching them struggle.',
          'Shall I ask the compiler to let you try again? Hee hee.',
        ],
      },
    },

    'pista-error': {
      rust: {
        clips: ['agree', 'look_around', 'standing_relax'],
        habla: 1,
        es: [
          'Buena idea mirar la explicación. Así es como se aprende de verdad.',
          'Eso es: leer el error es la mitad de arreglarlo.',
          'Aquí tienes la explicación oficial. Y si el curso lo trata, te digo dónde.',
          'Me encanta que preguntes. Los que preguntan acaban sabiendo.',
          'Léelo con calma. Luego vuelve al código y busca esa misma situación.',
        ],
        en: [
          'Good idea to look at the explanation. That is how you really learn.',
          'That is it: reading the error is half of fixing it.',
          'Here is the official explanation. And if the course covers it, I will tell you where.',
          'I love that you ask. Those who ask end up knowing.',
          'Read it calmly. Then go back to the code and look for the same situation.',
        ],
      },
      baby: {
        clips: ['laugh_01', 'look_around', 'play_mobile_game'],
        habla: 0.7,
        es: [
          '¿Necesitas que te lean el error? Jijiji.',
          'Yo me sé todos los códigos de memoria. E0382, E0499… ¿sigo?',
          'Mira, mira, va a leer las instrucciones. Qué aplicado.',
          'Lee, lee. Yo mientras me echo una partidita.',
          'Ese error es facilísimo. Para mí.',
        ],
        en: [
          'Do you need someone to read you the error? Hee hee.',
          'I know every code by heart. E0382, E0499… shall I go on?',
          'Look, look, they are reading the instructions. How studious.',
          'Read, read. I will play a game meanwhile.',
          'That error is super easy. For me.',
        ],
      },
    },

    'capitulo-terminado': {
      baby: {
        clips: ['dance_02', 'dance_03', 'dance_04', 'flip', 'victory_celebration'],
        habla: 1,
        es: [
          '¡Capítulo terminado! ¡A bailar!',
          'Has terminado el capítulo. ¡Increíble! Bueno, creíble. Un poco.',
          '¡Fiesta! Pero que conste que yo lo terminé antes.',
          '¡Bieeen! ¿Ves? Tampoco eras tan torpe.',
          'Uno menos. Venga, el siguiente, que me aburro.',
          '¡Papá, baila! Que se lo ha ganado.',
          'Vale, te lo reconozco: hoy me has impresionado. Un poquito.',
        ],
        en: [
          'Chapter finished! Let us dance!',
          'You finished the chapter. Incredible! Well, credible. A bit.',
          'Party! But for the record, I finished it first.',
          'Yay! See? You were not that clumsy after all.',
          'One down. Come on, the next one, I am getting bored.',
          'Dad, dance! They earned it.',
          'Fine, I admit it: you impressed me today. A tiny bit.',
        ],
      },
      rust: {
        clips: ['dance_01', 'dance_02', 'dance_04', 'victory_celebration'],
        habla: 0.7,
        es: [
          'Capítulo completo. Me has hecho mover las caderas, y eso ya no es fácil.',
          'Todo resuelto. Esto se celebra, aunque me cruja todo.',
          'Bien hecho. Lo que se aprende en cada capítulo no se oxida.',
          'Terminado. Descansa un poco antes del siguiente: el cerebro también compila.',
          'Enhorabuena. Estoy orgulloso, y no lo digo a menudo.',
        ],
        en: [
          'Chapter complete. You made me move my hips, and that is not easy anymore.',
          'All solved. This calls for a celebration, even if everything creaks.',
          'Well done. What you learn in each chapter does not rust.',
          'Finished. Rest a little before the next one: brains compile too.',
          'Congratulations. I am proud, and I do not say that often.',
        ],
      },
    },

    hito: {
      rust: {
        clips: ['sing_01', 'agree', 'clap'],
        habla: 1,
        es: [
          'Ese reto ya no vuelve al repaso. Lo has aprendido de verdad.',
          'Cuatro veces bien, separadas en el tiempo. Eso ya es memoria de la buena.',
          'Lo que se repasa no se oxida. Bien hecho.',
        ],
        en: [
          'That challenge will not come back for review. You have really learned it.',
          'Right four times, spread over time. That is real memory.',
          'What you review does not rust. Well done.',
        ],
      },
      baby: {
        clips: ['heart_pose', 'cheer', 'jump'],
        habla: 0.8,
        es: [
          'Vale, ese ya te lo sabes. Te borro un fallo de mi libreta.',
          '¡Uno menos en el repaso! ¿Y ahora de qué me río yo?',
          'Bueno… esta vez sí que lo sabías.',
        ],
        en: [
          'Fine, you know that one now. I will erase a mistake from my notebook.',
          'One less to review! What am I going to laugh at now?',
          'Well… this time you really knew it.',
        ],
      },
    },
  };

  /** Quién habla primero: el que tiene `habla: 1` y va primero en el guion del evento. */
  const QUIENES = ['rust', 'baby'];

  /**
   * Elige al azar evitando las últimas que salieron (memoria por lista). `aleatorio` se inyecta en los tests.
   * Devuelve el índice elegido.
   */
  function elegir(lista, recientes, aleatorio) {
    const memoria = Math.min(recientes.length, Math.max(0, lista.length - 1), 4);
    const vetados = new Set(recientes.slice(-memoria));
    const libres = lista.map((_, i) => i).filter((i) => !vetados.has(i));
    const i = libres[Math.floor(aleatorio() * libres.length)] ?? 0;
    recientes.push(i);
    if (recientes.length > 8) recientes.shift();
    return i;
  }

  /**
   * Crea un «director» que, para cada evento, decide qué animación hace cada uno y qué dice (si dice algo), sin
   * repetir lo último. Devuelve `[{quien, clip, texto|null}]` en el orden del guion (el que habla primero, primero).
   * @param {object} [o]
   * @param {() => number} [o.aleatorio]
   */
  function director(o = {}) {
    const aleatorio = o.aleatorio ?? Math.random;
    const recientes = new Map();
    const memoria = (clave) => {
      if (!recientes.has(clave)) recientes.set(clave, []);
      return recientes.get(clave);
    };
    function escena(evento, idioma) {
      const g = GUION[evento];
      let salida = null;
      if (g) {
        salida = Object.keys(g).filter((q) => QUIENES.includes(q)).map((quien) => {
          const p = g[quien];
          const clip = p.clips[elegir(p.clips, memoria(`${evento}/${quien}/clip`), aleatorio)];
          const frases = p[idioma] ?? p.es;
          const habla = frases?.length && aleatorio() < p.habla;
          const texto = habla ? frases[elegir(frases, memoria(`${evento}/${quien}/${idioma}`), aleatorio)] : null;
          return { quien, clip, texto };
        });
      }
      return salida;
    }
    return { escena };
  }

  /** El clip «de foto» de cada evento y personaje (el primero de su lista): lo usa el modo «fijos». */
  const pose = (evento, quien) => GUION[evento]?.[quien]?.clips[0] ?? null;

  window.DBVGuion = Object.freeze({ GUION, director, elegir, pose, EVENTOS: Object.freeze(Object.keys(GUION)) });
})();
