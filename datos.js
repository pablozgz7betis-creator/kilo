// datos.js: ejercicios, sesiones, grupos de alimentos y alimentos de partida.
'use strict';
const Datos = (() => {
  /* eq: barra | par | una | goma | corporal. rol: pri | acc | core.
     ini: carga inicial como fracción del peso corporal (hombre, sin experiencia). fm: factor mujer.
     lado: se hace por cada lado. seg: por tiempo. pp: semana mínima tras el parto. */
  const EJ = {
    sentBarra: { n: 'Sentadilla con barra', eq: 'barra', rol: 'pri', ini: .42, fm: .75, mus: 'Piernas y glúteo',
      pasos: ['Barra sobre los trapecios, pies al ancho de hombros.', 'Baja llevando la cadera atrás y las rodillas hacia fuera, hasta donde la espalda siga neutra.', 'Sube empujando todo el pie contra el suelo.'],
      ojo: 'Solo con soportes. Sin ellos, usa la sentadilla goblet.',
      fig: { a: { c: [46, 48], t: 5, ms: [-3, 3], p: [48, 88], cd: 1 }, b: { c: [34, 68], t: 34, ms: [-4, 2] }, eq: 'disco', delante: 1 } },
    goblet: { n: 'Sentadilla goblet', eq: 'una', rusa: 1, rol: 'pri', ini: .2, fm: .75, mus: 'Piernas y glúteo',
      pasos: ['Sujeta el peso pegado al pecho con las dos manos.', 'Baja entre las rodillas con el pecho alto.', 'Sube empujando el suelo, sin despegar los talones.'],
      ojo: 'Si se te cae el pecho hacia delante, baja menos.',
      fig: { a: { c: [46, 48], t: 3, ms: [9, 8], p: [48, 88], cd: 1 }, b: { c: [34, 69], t: 25 }, eq: 'manc', delante: 1 } },
    sentBanco: { n: 'Sentadilla a banco', eq: 'una', rusa: 1, rol: 'pri', ini: .12, fm: .75, mus: 'Piernas y glúteo', pp: 2,
      pasos: ['De espaldas al banco, pies al ancho de caderas o algo más.', 'Siéntate despacio, tocando el banco sin dejarte caer.', 'Suelta el aire al levantarte.'],
      ojo: 'Es la versión más segura si estás embarazada o empezando: el banco marca el tope.',
      fig: { a: { c: [46, 48], t: 3, ms: [9, 8], p: [50, 88], cd: 1 }, b: { c: [30, 65], t: 22 }, eq: 'manc', delante: 1, fondo: [['banco', 12, 69, 26]] } },
    bulgara: { n: 'Zancada búlgara', eq: 'una', rusa: 1, rol: 'pri', ini: .1, fm: .7, lado: 1, mus: 'Piernas y glúteo',
      pasos: ['Empeine del pie de atrás sobre el banco, pie de delante adelantado.', 'Baja recto hasta que el muslo quede casi paralelo al suelo.', 'Sube con la pierna de delante; la otra solo equilibra.'],
      ojo: 'Peso en la mano contraria a la pierna que trabaja.',
      fig: { a: { c: [44, 50], t: 8, ms: [2, 25], p: [56, 88], p2: [24, 66], rd2: -1, cd: 1 }, b: { c: [38, 64], t: 18 }, eq: 'manc', delante: 1, fondo: [['banco', 8, 69, 24]] } },
    zancada: { n: 'Zancada atrás', eq: 'una', rusa: 1, rol: 'pri', ini: .12, fm: .7, lado: 1, mus: 'Piernas y glúteo',
      pasos: ['De pie, da un paso largo hacia atrás.', 'Baja hasta casi tocar el suelo con la rodilla de atrás.', 'Vuelve empujando con el pie de delante.'],
      ojo: 'Peso en la mano contraria a la pierna de delante, y la rodilla en línea con el pie.',
      fig: { a: { c: [50, 48], t: 3, ms: [1, 25], p: [54, 88], p2: [48, 88], cd: 1 }, b: { c: [44, 63], t: 8, p2: [18, 86] }, eq: 'manc', delante: 1 } },
    hipthrust: { n: 'Hip thrust con barra', eq: 'barra', rol: 'pri', ini: .5, fm: .95, mus: 'Glúteo',
      pasos: ['Parte alta de la espalda en el borde del banco, barra en el pliegue de la cadera con una toalla.', 'Empuja con los talones hasta alinear hombros, cadera y rodillas.', 'Aguanta un segundo arriba y baja lento.'],
      ojo: 'Sube con el glúteo, no arqueando la zona lumbar. Barbilla metida.',
      fig: { a: { c: [48, 82], s: [30, 63], h: [24, 55], m: [47, 76], p: [74, 88], rd: -1, cd: 1 }, b: { c: [54, 63], s: [28, 62], h: [20, 57], m: [52, 57] }, eq: 'disco', en: 'c', delante: 1, fondo: [['banco', 8, 66, 24]] } },
    puente: { n: 'Puente de glúteo', eq: 'corporal', rol: 'core', reps: [12, 15], mus: 'Glúteo', pp: 2, supino: 1,
      pasos: ['Boca arriba, rodillas dobladas y pies apoyados.', 'Sube la cadera apretando el glúteo.', 'Baja despacio, vértebra a vértebra.'],
      ojo: 'Si notas la lumbar, sube menos.',
      fig: { a: { c: [52, 86], s: [27, 86], h: [17, 85], m: [47, 88], p: [70, 88], rd: -1, cd: 0 }, b: { c: [50, 73], s: [27, 85], h: [17, 85] }, fondo: [] } },
    rdl: { n: 'Peso muerto rumano', eq: 'barra', rol: 'pri', ini: .4, fm: .75, mus: 'Isquios y glúteo', carga: 1,
      pasos: ['De pie, barra pegada a los muslos, rodillas algo flexionadas.', 'Lleva la cadera atrás y deja que la barra baje rozando las piernas.', 'Para a media espinilla o antes si la espalda se redondea. Vuelve empujando la cadera.'],
      ojo: 'Si no llegas sin redondear la espalda, recorta el recorrido antes que perder la postura.',
      fig: { a: { c: [46, 48], t: 3, ms: [4, 25], p: [48, 88], cd: 1 }, b: { c: [34, 51], t: 72, ms: [-4, 25] }, eq: 'disco', delante: 1 } },
    pressBanca: { n: 'Press de banca', eq: 'barra', rol: 'pri', ini: .4, fm: .6, mus: 'Pecho y tríceps', supino: 1,
      pasos: ['Tumbado, escápulas juntas y pies firmes.', 'Baja la barra controlada a la parte baja del pecho.', 'Empuja hasta estirar los brazos.'],
      ojo: 'Entrenas sin ayudante: deja 2 repeticiones en reserva y no uses cierres, así puedes volcar los discos si te atascas.',
      fig: { a: { c: [58, 59], s: [32, 59], h: [22, 58], m: [35, 34], p: [74, 88], rd: -1, cd: 1 }, b: { m: [36, 52] }, eq: 'disco', delante: 1, fondo: [['banco', 14, 64, 50]] } },
    press1: { n: 'Press en banco a una mano', eq: 'una', rol: 'pri', ini: .13, fm: .6, lado: 1, mus: 'Pecho y tríceps', supino: 1,
      pasos: ['Tumbado en el banco con una mancuerna, la otra mano en el abdomen.', 'Baja el codo hasta la altura del banco.', 'Empuja sin que el tronco gire.'],
      ojo: 'Permite cargar mucho más que con dos mancuernas y no necesita soportes.',
      fig: { a: { c: [58, 59], s: [32, 59], h: [22, 58], m: [33, 34], p: [74, 88], rd: -1, cd: 1 }, b: { m: [36, 51] }, eq: 'manc', delante: 1, fondo: [['banco', 14, 64, 50]] } },
    pressInc: { n: 'Press inclinado con mancuernas', eq: 'par', rol: 'acc', ini: .1, fm: .6, mus: 'Pecho alto y hombro',
      pasos: ['Respaldo a 30 o 45 grados, mancuernas a la altura del pecho.', 'Empuja hacia arriba juntándolas ligeramente.', 'Baja en 3 segundos.'],
      ojo: 'Con 7,5 kg por mano, la dificultad la pone la bajada lenta.',
      fig: { a: { c: [54, 69], s: [37, 49], m: [46, 25], p: [74, 88], rd: -1, cd: 1 }, b: { m: [48, 42] }, eq: 'manc', delante: 1, fondo: [['inclinado', 26, 42, 50, 74]] } },
    flexion: { n: 'Flexiones', eq: 'corporal', rol: 'acc', reps: [8, 20], mus: 'Pecho y tríceps',
      pasos: ['Manos algo más abiertas que los hombros, cuerpo recto.', 'Baja el pecho hasta casi tocar el suelo.', 'Empuja sin hundir la cadera.'],
      ojo: '¿Demasiado fácil? Goma por la espalda o pies en alto. ¿Difícil? Manos en el banco.',
      fig: { a: { c: [50, 73], s: [25, 65], m: [24, 90], p: [88, 87], cd: -1, rd: 0 }, b: { c: [51, 83], s: [26, 82], m: [24, 90] }, pie: 0 } },
    flexInc: { n: 'Flexiones con manos en el banco', eq: 'corporal', rol: 'acc', reps: [8, 15], mus: 'Pecho y tríceps', pp: 6,
      pasos: ['Manos en el borde del banco, cuerpo recto.', 'Baja el pecho hacia el banco.', 'Suelta el aire al empujar.'],
      ojo: 'Cuanto más alto el apoyo, más fácil. En la pared es la versión más suave.',
      fig: { a: { c: [51, 60], s: [30, 44], m: [23, 67], p: [80, 88], cd: -1, rd: 0 }, b: { c: [49, 68], s: [26, 55], m: [23, 67] }, pie: 0, fondo: [['banco', 6, 69, 24]] } },
    militar: { n: 'Press militar', eq: 'barra', rol: 'pri', ini: .25, fm: .6, mus: 'Hombro y tríceps',
      pasos: ['De pie, barra a la altura de la clavícula, glúteo y abdomen apretados.', 'Empuja hacia arriba pasando la barra cerca de la cara.', 'Termina con la barra sobre la cabeza y baja controlado.'],
      ojo: 'Si arqueas la espalda para subirla, hay demasiado peso.',
      fig: { a: { c: [48, 48], t: 0, ms: [8, 1], p: [48, 88], cd: 1 }, b: { ms: [2, -25] }, eq: 'disco', delante: 1 } },
    hombro1: { n: 'Press de hombro sentado a una mano', eq: 'una', rol: 'acc', ini: .1, fm: .6, lado: 1, mus: 'Hombro', pp: 6,
      pasos: ['Sentado con la espalda apoyada, mancuerna a la altura de la oreja.', 'Empuja hacia arriba soltando el aire.', 'Baja hasta la altura de la oreja.'],
      ojo: 'La espalda apoyada descarga la zona lumbar.',
      fig: { a: { c: [44, 63], s: [43, 37], ms: [9, 0], p: [62, 88], rd: -1, cd: 1 }, b: { ms: [2, -25] }, eq: 'manc', delante: 1, fondo: [['respaldo', 35, 34, 56, 69]] } },
    laterales: { n: 'Elevaciones laterales con goma', eq: 'goma', rol: 'acc', reps: [12, 20], mus: 'Hombro',
      pasos: ['Pisa la goma con los dos pies y coge un extremo en cada mano.', 'Sube los brazos hasta la altura de los hombros, codos algo flexionados.', 'Baja despacio.'],
      ojo: 'Con vuestros discos se salta de 1 a 6 kg por mano. La goma permite subir poco a poco.',
      fig: { a: { c: [50, 48], s: [50, 22], m: [57, 46], m2: [43, 46], p: [55, 88], p2: [45, 88], cd: -1, cd2: 1, rd: -1, rd2: 1 }, b: { m: [75, 24], m2: [25, 24] }, goma: [50, 90], goma2: 1, frente: 1, pie: 0 } },
    remo1: { n: 'Remo a una mano', eq: 'una', rusa: 1, rol: 'pri', ini: .18, fm: .7, lado: 1, mus: 'Espalda', pp: 6,
      pasos: ['Una mano apoyada en el banco, espalda plana.', 'Tira del peso hacia la cadera, codo pegado.', 'Baja hasta estirar el brazo del todo.'],
      ojo: 'El tronco no gira. Con apoyo, la lumbar trabaja mucho menos que en el remo con barra.',
      fig: { a: { c: [34, 50], s: [59, 43], m2: [66, 66], m: [58, 69], p: [28, 88], p2: [38, 88], cd: 1, cd2: 1 }, b: { m: [47, 52] }, eq: 'manc', delante: 1, fondo: [['banco', 54, 69, 36]] } },
    remoBarra: { n: 'Remo con barra', eq: 'barra', rol: 'pri', ini: .35, fm: .65, mus: 'Espalda', carga: 1,
      pasos: ['Tronco inclinado unos 45 grados, espalda neutra.', 'Tira de la barra hacia el ombligo.', 'Baja controlado sin moverte de cintura.'],
      ojo: 'Si la lumbar se cansa antes que la espalda, pásate al remo a una mano.',
      fig: { a: { c: [36, 50], t: 58, ms: [-1, 26], p: [46, 88], cd: 1 }, b: { ms: [-12, 13] }, eq: 'disco', delante: 1 } },
    remoGoma: { n: 'Remo sentado con goma', eq: 'goma', rol: 'acc', reps: [12, 20], mus: 'Espalda', pp: 6,
      pasos: ['Sentado en el suelo o en el banco, goma por la planta de los pies.', 'Tira llevando los codos atrás y juntando las escápulas.', 'Vuelve despacio.'],
      ojo: 'Pecho alto. No te eches hacia atrás para ganar fuerza.',
      fig: { a: { c: [34, 84], s: [35, 58], m: [59, 66], p: [73, 85], cd: 1, rd: -1 }, b: { m: [43, 67] }, goma: [76, 82] } },
    jalonGoma: { n: 'Jalón con goma', eq: 'goma', rol: 'acc', reps: [12, 20], mus: 'Espalda',
      pasos: ['Goma anclada arriba (puerta o barra), de rodillas.', 'Tira llevando los codos a las costillas.', 'Deja que la goma te estire los brazos sin perder tensión.'],
      ojo: 'Comprueba el anclaje con un tirón fuerte antes de empezar.',
      fig: { a: { c: [42, 66], s: [43, 40], m: [56, 18], p: [26, 89], rd: -1, cd: 1 }, b: { m: [52, 40] }, goma: [64, 5], pie: 0, fondo: [['ancla', 64, 5]] } },
    facepull: { n: 'Face pull con goma', eq: 'goma', rol: 'acc', reps: [15, 20], mus: 'Hombro posterior', pp: 6,
      pasos: ['Goma anclada a la altura de la cara.', 'Tira hacia la frente separando las manos, codos altos.', 'Aguanta un segundo y vuelve.'],
      ojo: 'Compensa las horas con los brazos por delante o en alto. Calidad, no tensión.',
      fig: { a: { c: [40, 48], s: [40, 22], m: [65, 20], p: [42, 88], cd: 1 }, b: { m: [51, 13] }, goma: [92, 18], fondo: [['ancla', 92, 18]] } },
    curl: { n: 'Curl con barra', eq: 'barra', rol: 'acc', ini: .2, fm: .6, mus: 'Bíceps',
      pasos: ['De pie, barra con las palmas hacia delante.', 'Sube sin mover los codos del costado.', 'Baja en 3 segundos.'],
      ojo: 'Si balanceas el cuerpo, baja peso.',
      fig: { a: { c: [48, 48], t: 0, ms: [4, 25], p: [48, 88], cd: 1 }, b: { ms: [14, 5] }, eq: 'disco', delante: 1 } },
    triceps: { n: 'Extensión de tríceps con goma', eq: 'goma', rol: 'acc', reps: [12, 20], mus: 'Tríceps',
      pasos: ['Goma anclada arriba, codos pegados al cuerpo.', 'Estira los brazos hacia abajo.', 'Vuelve sin separar los codos.'],
      ojo: 'Solo se mueve el antebrazo.',
      fig: { a: { c: [42, 48], t: 4, ms: [13, 5], p: [42, 88], cd: 1 }, b: { ms: [6, 25] }, goma: [66, 4], fondo: [['ancla', 66, 4]] } },
    pallof: { n: 'Press Pallof con goma', eq: 'goma', rol: 'core', reps: [10, 12], lado: 1, mus: 'Abdomen, antirrotación', pp: 6,
      pasos: ['Goma anclada a un lado, a la altura del pecho. Manos en el pecho.', 'Estira los brazos al frente sin dejar que la goma te gire.', 'Aguanta 2 segundos y vuelve.'],
      ojo: 'El trabajo es no moverse. Aléjate del anclaje para hacerlo más duro.',
      fig: { a: { c: [48, 48], t: 0, ms: [9, 9], p: [48, 88], cd: 1 }, b: { ms: [25, 6] }, goma: [18, 56], fondo: [['ancla', 18, 56]] } },
    plancha: { n: 'Plancha', eq: 'corporal', rol: 'core', seg: [20, 45], mus: 'Abdomen',
      pasos: ['Antebrazos en el suelo, codos bajo los hombros.', 'Cuerpo recto de la cabeza a los talones.', 'Aprieta glúteo y abdomen, y respira.'],
      ojo: 'Si la cadera se hunde, la serie ha terminado.',
      fig: { a: { c: [50, 79], s: [25, 75], m: [13, 89], p: [88, 87], cd: -1, rd: 0 }, pie: 0 } },
    planchaLat: { n: 'Plancha lateral', eq: 'corporal', rol: 'core', seg: [15, 30], lado: 1, mus: 'Oblicuos',
      pasos: ['De lado, antebrazo en el suelo y codo bajo el hombro.', 'Sube la cadera hasta alinear el cuerpo.', 'Aguanta respirando.'],
      ojo: 'Más fácil con las rodillas apoyadas.',
      fig: { a: { c: [52, 86], s: [28, 76], m: [16, 89], m2: [31, 51], p: [90, 88], cd: -1, cd2: 1, rd: 0 }, b: { c: [53, 79], s: [28, 74], m2: [31, 49] }, pie: 0 } },
    deadbug: { n: 'Dead bug', eq: 'corporal', rol: 'core', reps: [8, 10], lado: 1, mus: 'Abdomen profundo', pp: 6, supino: 1,
      pasos: ['Boca arriba, brazos al techo y rodillas a 90 grados.', 'Estira a la vez el brazo y la pierna contrarios.', 'Vuelve y cambia de lado.'],
      ojo: 'La zona lumbar no se despega del suelo en ningún momento.',
      fig: { a: { c: [54, 85], s: [29, 85], h: [19, 84], m: [31, 60], m2: [29, 60], p: [74, 66], p2: [73, 66], rd: -1, rd2: -1 }, b: { m2: [6, 76], p: [93, 80] }, pie: 0 } },
    birddog: { n: 'Bird-dog', eq: 'corporal', rol: 'core', reps: [8, 10], lado: 1, mus: 'Espalda y abdomen', pp: 6,
      pasos: ['A cuatro patas, manos bajo hombros y rodillas bajo caderas.', 'Estira el brazo y la pierna contrarios.', 'Aguanta 2 segundos sin girar la cadera.'],
      ojo: 'Imagina un vaso de agua sobre la espalda.',
      fig: { a: { c: [57, 63], s: [32, 62], m: [32, 88], m2: [33, 88], p: [76, 88], p2: [77, 88], rd: 1, rd2: 1, h: [23, 60] }, b: { m2: [7, 57], p2: [97, 61] }, pie: 0 } },
    gato: { n: 'Gato-camello', eq: 'corporal', rol: 'core', reps: [8, 10], mus: 'Movilidad de espalda', pp: 0,
      pasos: ['A cuatro patas.', 'Redondea la espalda hacia el techo soltando el aire.', 'Arquea suavemente al coger aire.'],
      ojo: 'Lento y sin forzar los extremos.',
      fig: { a: { c: [57, 63], s: [32, 63], h: [24, 71], ar: -5, m: [32, 89], p: [76, 88], rd: 1 }, b: { h: [22, 57], ar: 4 }, pie: 0, vel: 4200 } },
    respira: { n: 'Respiración y suelo pélvico', eq: 'corporal', rol: 'core', reps: [8, 10], mus: 'Suelo pélvico y abdomen profundo', pp: 0,
      pasos: ['Sentada, manos en las costillas. Coge aire ensanchándolas.', 'Al soltar el aire, eleva el suelo pélvico como si cortaras el pis y aguanta 5 segundos.', 'Relájalo del todo antes de repetir.'],
      ojo: 'Relajar cuenta tanto como apretar. No lo hagas mientras orinas.',
      fig: { a: { c: [44, 63], s: [44, 37], ms: [6, 15], p: [62, 88], rd: -1, cd: 1 }, b: { ms: [10, 14], ar: -2 }, fondo: [['banco', 32, 69, 26]], vel: 5000 } },
    almeja: { n: 'Almeja con goma', eq: 'goma', rol: 'acc', reps: [12, 20], lado: 1, mus: 'Glúteo medio', pp: 6,
      pasos: ['De lado, rodillas dobladas y goma por encima de ellas.', 'Abre la rodilla de arriba sin separar los pies.', 'Cierra despacio.'],
      ojo: 'La cadera no se va hacia atrás.',
      fig: { a: { c: [52, 82], s: [27, 80], h: [17, 79], m: [42, 85], cd: 0, p: [58, 89], k: [71, 88], p2: [58, 87], k2: [71, 84] }, b: { k2: [66, 64] }, gomaK: 1, pie: 0 } },
    // Parque
    dominada: { n: 'Dominadas', eq: 'corporal', rol: 'pri', reps: [3, 10], mus: 'Espalda y bíceps',
      pasos: ['Agarre algo más ancho que los hombros.', 'Tira hasta pasar la barbilla de la barra.', 'Baja en 3 segundos hasta estirar los brazos.'],
      ojo: '¿No salen 3? Pisa una goma atada a la barra, o haz solo la bajada.',
      fig: { a: { c: [47, 60], s: [48, 34], m: [54, 9], p: [36, 84], rd: -1, cd: 1 }, b: { c: [45, 46], s: [47, 20], p: [34, 70] }, fondo: [['barra', 54, 8]], delante: 1 } },
    remoInv: { n: 'Remo invertido en barra baja', eq: 'corporal', rol: 'acc', reps: [6, 15], mus: 'Espalda',
      pasos: ['Colgado bajo una barra baja, cuerpo recto y talones en el suelo.', 'Lleva el pecho a la barra.', 'Baja controlado.'],
      ojo: 'Más horizontal, más difícil.',
      fig: { a: { c: [56, 77], s: [32, 67], m: [34, 41], p: [93, 88], cd: 1, rd: 0 }, b: { c: [57, 67], s: [34, 54] }, pie: 0, fondo: [['barra', 34, 40]] } },
    fondos: { n: 'Fondos en paralelas', eq: 'corporal', rol: 'pri', reps: [4, 12], mus: 'Pecho y tríceps',
      pasos: ['Brazos estirados sobre las barras.', 'Baja con el tronco algo inclinado hasta que los codos lleguen a 90 grados.', 'Empuja hasta estirar.'],
      ojo: 'Si el hombro molesta, baja menos o cambia a flexiones.',
      fig: { a: { c: [47, 53], s: [49, 27], m: [51, 52], p: [36, 80], rd: -1, cd: 1 }, b: { c: [43, 65], s: [54, 41], p: [30, 86] }, fondo: [['paralela', 38, 54, 28]] } },
    rodillas: { n: 'Elevación de rodillas colgado', eq: 'corporal', rol: 'core', reps: [6, 12], mus: 'Abdomen',
      pasos: ['Colgado de la barra, hombros activos.', 'Sube las rodillas hacia el pecho.', 'Baja sin balancearte.'],
      ojo: 'Si te balanceas, para un segundo abajo.',
      fig: { a: { c: [49, 60], s: [50, 34], m: [52, 9], p: [44, 86], rd: -1 }, b: { c: [47, 59], p: [66, 66] }, fondo: [['barra', 52, 8]] } },
    pike: { n: 'Flexiones pica', eq: 'corporal', rol: 'acc', reps: [5, 12], mus: 'Hombro',
      pasos: ['Cadera alta, cuerpo en V invertida.', 'Baja la cabeza hacia el suelo por delante de las manos.', 'Empuja y vuelve.'],
      ojo: 'Es el press militar del parque.',
      fig: { a: { c: [50, 47], s: [33, 66], m: [24, 90], p: [64, 87], cd: -1, rd: 1 }, b: { c: [46, 56], s: [28, 77] }, pie: 0 } },
    paseoZancada: { n: 'Zancadas caminando', eq: 'corporal', rol: 'acc', reps: [10, 20], lado: 1, mus: 'Piernas y glúteo',
      pasos: ['Paso largo hacia delante.', 'Baja hasta casi tocar el suelo con la rodilla.', 'Impúlsate al siguiente paso.'],
      ojo: 'Tronco recto. ¿Fácil? Con tobilleras lastradas.',
      fig: { a: { c: [48, 48], t: 3, ms: [3, 24], p: [52, 88], p2: [46, 88] }, b: { c: [44, 63], t: 8, ms: [6, 22], p: [58, 88], p2: [18, 86] } } }
  };

  for (const k in EJ) EJ[k].id = k;

  /* Cardio: bloques cronometrados */
  const CARDIO = {
    correr: { n: 'Carrera', fig: { a: { c: [48, 46], t: 8, m: [66, 34], m2: [36, 42], p: [66, 78], p2: [22, 72], cd: 1, cd2: 1, rd: -1 }, b: { c: [48, 48], m: [40, 42], m2: [64, 35], p: [34, 84], p2: [60, 82] }, vel: 900 } },
    caminar: { n: 'Caminar', fig: { a: { c: [48, 48], t: 2, m: [57, 44], m2: [41, 45], p: [60, 87], p2: [36, 86], cd: 1, cd2: 1 }, b: { m: [42, 45], m2: [57, 44], p: [36, 86], p2: [60, 87] }, vel: 1500 } },
    bici: { n: 'Bici estática', fig: { a: { c: [41, 52], s: [57, 32], m: [72, 45], p: [52, 67], p2: [52, 84], cd: 1, rd: -1 }, b: { p: [54, 84], p2: [50, 67] }, fondo: [['bici']], vel: 1300 } }
  };
  const B = (t, min, e) => ({ t, min, e }); // e: 1 suave, 2 medio, 3 fuerte
  const inter = (n, f, r, tf, tr) => Array.from({ length: n }, () => [B(tf, f, 3), B(tr, r, 1)]).flat();
  const BICI = {
    musculo: { n: 'Rodaje suave', d: 'Corto y fácil, para no restar recuperación a las pesas.', bl: [B('Calienta', 5, 1), B('Ritmo cómodo', 15, 2), B('Afloja', 5, 1)] },
    tonificar: { n: 'Ritmo continuo', d: 'Puedes hablar en frases cortas.', bl: [B('Calienta', 5, 1), B('Ritmo continuo', 25, 2), B('Afloja', 5, 1)] },
    perder: { n: 'Continuo con cambios', d: 'Seis cambios fuertes de 1 minuto sobre una base cómoda.', bl: [B('Calienta', 6, 1), ...inter(6, 1, 2, 'Fuerte', 'Cómodo'), B('Ritmo continuo', 12, 2), B('Afloja', 4, 1)] },
    mantener: { n: 'Cuatro por cuatro', d: 'Cuatro bloques fuertes de 4 minutos. Es lo que más mejora el fondo.', bl: [B('Calienta', 8, 1), ...inter(4, 4, 3, 'Fuerte', 'Suave'), B('Afloja', 4, 1)] },
    suave: { n: 'Paseo en bici', d: 'Siempre pudiendo hablar sin ahogarte. Sillín alto y manillar cerca.', bl: [B('Empieza muy suave', 5, 1), B('Ritmo de conversación', 15, 2), B('Afloja', 5, 1)] }
  };
  const ANDAR = { n: 'Caminata', d: 'Ritmo vivo, pero pudiendo hablar.', bl: [B('Empieza suave', 5, 1), B('Ritmo vivo', 20, 2), B('Afloja', 5, 1)] };

  /* Sesiones de pesas. 'a|b': la primera si hay soportes para la barra, la segunda si no */
  const SES = {
    A: ['sentBarra|goblet', 'pressBanca|press1', 'remo1', 'hipthrust', 'hombro1', 'pallof', 'plancha'],
    B: ['rdl', 'militar', 'jalonGoma', 'bulgara', 'flexion', 'facepull', 'planchaLat'],
    C: ['zancada', 'pressInc', 'remoBarra', 'hipthrust', 'laterales', 'curl', 'triceps', 'deadbug']
  };
  const PARQUE = ['dominada', 'fondos', 'remoInv', 'paseoZancada', 'pike', 'flexion', 'rodillas'];
  const EMB = {
    1: ['gato', 'sentBanco', 'remo1', 'puente', 'flexInc', 'almeja', 'hombro1', 'pallof', 'birddog', 'respira'],
    2: ['gato', 'sentBanco', 'remoGoma', 'flexInc', 'almeja', 'hombro1', 'pallof', 'birddog', 'respira'],
    3: ['gato', 'sentBanco', 'remoGoma', 'flexInc', 'almeja', 'facepull', 'birddog', 'respira']
  };
  const POST = {
    0: ['respira', 'gato', 'puente', 'sentBanco'],
    1: ['respira', 'gato', 'sentBanco', 'remo1', 'flexInc', 'puente', 'almeja', 'hombro1', 'pallof', 'deadbug']
  };
  const LUMBAR = [['gato', '10 lentas'], ['birddog', '8 por lado'], ['deadbug', '8 por lado'], ['puente', '15'], ['planchaLat', '20 s por lado']];

  /* ---------- Grupos de alimentos para montar platos (por 100 g) ---------- */
  const G = {
    blanca: { n: 'Carne blanca', e: 'pollo, pavo, conejo; en crudo', p: 23, c: 0, g: 2.5, max: 250, min: 80 },
    roja: { n: 'Carne roja magra', e: 'ternera, solomillo de cerdo; en crudo', p: 21, c: 0, g: 6, max: 220, min: 80 },
    pblanco: { n: 'Pescado blanco', e: 'merluza, bacalao, dorada; en crudo', p: 18, c: 0, g: 2, max: 280, min: 100 },
    pazul: { n: 'Pescado azul', e: 'salmón, sardina, caballa; en crudo', p: 20, c: 0, g: 11, max: 220, min: 80 },
    huevos: { n: 'Huevos', e: 'talla M o L', p: 12.5, c: .7, g: 10, ud: 55, un: ['huevo', 'huevos'], max: 165, min: 55 },
    conserva: { n: 'Pescado en conserva al natural', e: 'atún claro, caballa; escurrido', p: 24, c: 0, g: 1.5, max: 160, min: 50 },
    legumbre: { n: 'Legumbre cocida', e: 'lentejas, garbanzos, alubias', p: 8, c: 16, g: 1.5, max: 300, min: 120 },
    tofu: { n: 'Tofu', e: 'firme', p: 14, c: 2, g: 8, max: 250, min: 80 },
    skyr: { n: 'Skyr o yogur alto en proteína', e: 'mira que ponga 9 g o más por 100 g', p: 10, c: 4, g: .3, max: 350, min: 120 },
    batido: { n: 'Queso fresco batido 0 %', e: '', p: 8, c: 3.8, g: .2, max: 400, min: 120 },
    whey: { n: 'Proteína en polvo', e: 'suero', p: 78, c: 7, g: 5, max: 40, min: 10 },
    fiambre: { n: 'Fiambre de pavo', e: '90 % de carne o más', p: 19, c: 2, g: 1.5, max: 120, min: 30 },
    burgos: { n: 'Queso fresco', e: 'tipo Burgos, pasteurizado', p: 11, c: 3, g: 11, max: 150, min: 40 },
    kefir: { n: 'Kéfir o yogur natural', e: '', p: 3.6, c: 4.5, g: 2, max: 300, min: 120 },
    avena: { n: 'Avena', e: 'copos', p: 13, c: 59, g: 7, max: 70 },
    pan: { n: 'Pan integral', e: '', p: 9, c: 44, g: 2.5, max: 100 },
    fruta: { n: 'Fruta', e: 'ya pelada', p: .7, c: 14, g: .3, max: 250 },
    tortitas: { n: 'Tortitas de arroz o maíz', e: '', p: 8, c: 81, g: 3, max: 30 },
    arroz: { n: 'Arroz', e: 'peso en seco', p: 7, c: 78, g: .9, max: 90 },
    pasta: { n: 'Pasta', e: 'peso en seco', p: 12.5, c: 71, g: 1.5, max: 100 },
    patata: { n: 'Patata o boniato', e: 'en crudo', p: 2, c: 18, g: .2, max: 350 },
    aove: { n: 'Aceite de oliva virgen extra', e: '10 g son una cucharada', p: 0, c: 0, g: 100, max: 30 },
    aguacate: { n: 'Aguacate', e: '', p: 2, c: 2, g: 15, max: 150 },
    secos: { n: 'Frutos secos', e: 'al natural', p: 18, c: 10, g: 55, max: 50 },
    crema: { n: 'Crema de cacahuete', e: '100 % cacahuete', p: 26, c: 13, g: 49, max: 40 },
    verdura: { n: 'Verdura', e: 'la que quieras', p: 1.6, c: 4, g: .3 }
  };
  const PLATO = {
    'Desayuno': { extra: ['pan', 'fruta'], prot: ['skyr', 'batido', 'whey', 'huevos', 'burgos'], hidr: ['avena', 'pan', 'fruta'], grasa: ['secos', 'crema', 'aguacate', 'aove'], fijo: [['fruta', 150]] },
    'Media mañana': { extra: ['pan', 'fruta'], prot: ['kefir', 'skyr', 'fiambre', 'burgos'], hidr: ['fruta', 'pan', 'tortitas'], grasa: ['secos', 'crema', 'aguacate'], fijo: [] },
    'Comida': { extra: ['pan', 'patata'], prot: ['blanca', 'pazul', 'roja', 'pblanco', 'legumbre', 'huevos', 'conserva', 'tofu'], hidr: ['arroz', 'pasta', 'patata', 'legumbre', 'pan'], grasa: ['aove', 'aguacate'], fijo: [['verdura', 250], ['fruta', 150]] },
    'Merienda': { extra: ['fruta', 'pan'], prot: ['batido', 'skyr', 'fiambre', 'whey', 'kefir'], hidr: ['tortitas', 'fruta', 'pan', 'avena'], grasa: ['secos', 'crema', 'aguacate'], fijo: [] },
    'Cena': { extra: ['pan', 'fruta'], prot: ['pblanco', 'huevos', 'pazul', 'blanca', 'conserva', 'tofu'], hidr: ['patata', 'pan', 'arroz', 'legumbre'], grasa: ['aove', 'aguacate'], fijo: [['verdura', 200]] }
  };
  // Alimentos de partida: valores genéricos por 100 g o 100 ml. por: ración habitual
  const A = (n, kcal, p, c, g, por, u = 'g') => ({ n, kcal, p, c, g, por, u });
  const ALI = [
    A('Kéfir desnatado', 32, 3.3, 4.5, 0, 200, 'ml'), A('Kéfir entero', 62, 3.4, 4.2, 3.5, 200, 'ml'),
    A('Frutos rojos congelados', 56, .5, 13.2, .4, 80), A('Proteína de suero en polvo', 400, 80, 10, 3, 30),
    A('Plátano (peso con piel)', 58, .8, 13.2, .2, 150), A('Plátano (sin piel)', 90, 1.1, 21, .3, 110),
    A('Café con leche desnatada', 19, 1.7, 2.6, .2, 180, 'ml'), A('Leche desnatada', 35, 3.4, 4.8, .2, 200, 'ml'), A('Leche semidesnatada', 46, 3.3, 4.8, 1.6, 200, 'ml'),
    A('Bebida de avena', 45, .8, 8, 1.2, 200, 'ml'), A('Skyr natural', 60, 10.5, 4, .2, 150), A('Yogur griego (10 % grasa)', 120, 3.6, 4, 10, 125),
    A('Yogur natural', 60, 3.7, 4.5, 3, 125), A('Queso fresco batido 0 %', 47, 8, 3.7, .2, 200), A('Avena en copos', 370, 13, 59, 7, 50),
    A('Cereales de trigo integral', 355, 11, 67, 2.5, 40), A('Pan integral', 240, 9, 43, 2.7, 50), A('Pan blanco', 265, 9, 52, 1.8, 50),
    A('Tortitas de arroz', 385, 8, 81, 3, 16), A('Crema de cacahuete', 610, 26, 13, 50, 15), A('Crema de cacao', 540, 6, 56, 31, 15),
    A('Avellanas', 655, 14, 7, 62, 20), A('Nueces', 670, 15, 7, 64, 20), A('Almendras', 610, 21, 9, 53, 20),
    A('Manzana', 52, .3, 12, .2, 180), A('Naranja', 45, .9, 9.5, .2, 180), A('Aguacate', 160, 2, 2, 15, 70),
    A('Huevo', 141, 12.5, .7, 9.8, 55), A('Pechuga de pollo (cruda)', 110, 23.5, 0, 1.8, 150), A('Pavo (crudo)', 108, 24, 0, 1.3, 150),
    A('Fiambre de pavo', 100, 19, 2, 1.8, 60), A('Ternera magra (cruda)', 135, 21, 0, 5.6, 150), A('Lomo de cerdo (crudo)', 140, 21.5, 0, 6, 150),
    A('Jamón serrano', 235, 30.5, .5, 12.5, 40), A('Salmón (crudo)', 200, 20, 0, 13.4, 150), A('Merluza (cruda)', 78, 17, 0, 1, 180),
    A('Atún claro al natural (escurrido)', 108, 25, 0, .8, 60), A('Sardinas en aceite (escurridas)', 208, 24, 0, 12.5, 60),
    A('Arroz (en seco)', 350, 7, 78, .9, 70), A('Pasta (en seco)', 355, 12.5, 71, 1.5, 80), A('Patata (cruda)', 78, 2, 17, .1, 250),
    A('Lentejas cocidas', 105, 8, 16, .6, 250), A('Garbanzos cocidos', 125, 7.5, 17.5, 2.6, 200), A('Verdura variada', 26, 1.6, 4, .3, 250),
    A('Tomate', 20, .9, 3.5, .2, 150), A('Ensalada verde', 16, 1.3, 2, .2, 100), A('Aceite de oliva', 899, 0, 0, 99.9, 10),
    A('Queso fresco de Burgos', 165, 12, 3.5, 11.5, 75), A('Queso semicurado', 390, 25, .5, 32, 30), A('Pizza', 250, 10.5, 30, 9.5, 300),
    A('Tortilla de patata', 180, 6, 13, 11.5, 150), A('Chocolate negro 85 %', 600, 10, 22, 50, 15)
  ].map((a, i) => ({ ...a, id: 'b' + i }));

  const EVITAR = {
    embarazo: ['Alcohol: nada.', 'Pez espada (emperador), atún rojo, tiburón (cazón, marrajo) y lucio, por el mercurio.', 'Carne, pescado, huevo o marisco crudos o poco hechos.', 'Embutido curado crudo, salvo indicación de tu matrona.', 'Leche y quesos sin pasteurizar.', 'Carne de caza.', 'Cafeína: máximo 200 mg al día, uno o dos cafés, contando té y cola.', 'Proteína en polvo, creatina u otros suplementos: solo si te los aprueba tu matrona o tu médico.'],
    lactancia: ['Alcohol: mejor nada.', 'Pez espada (emperador), atún rojo, tiburón y lucio, por el mercurio.', 'Cafeína: hasta 200 mg al día.', 'Dietas rápidas o por debajo de 1.800 kcal: pueden bajar la producción de leche.']
  };
  const PARAR = ['Sangrado o pérdida de líquido', 'Contracciones dolorosas o regulares', 'Dolor en el pecho o falta de aire antes de empezar', 'Mareo o dolor de cabeza', 'Debilidad que te afecta al equilibrio', 'Dolor o hinchazón en un gemelo'];
  return { EJ, CARDIO, BICI, ANDAR, SES, PARQUE, EMB, POST, LUMBAR, G, PLATO, ALI, EVITAR, PARAR };
})();
if (typeof module !== 'undefined') module.exports = Datos;
