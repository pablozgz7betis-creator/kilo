# Kilo

App de comida, entreno y descanso para el móvil, con varias personas. Se instala desde el navegador y funciona sin conexión.

La portada de cada día es la balanza de Anubis: en un platillo, lo que gastas; en el otro, lo que comes. Debajo, tres pilares: comida, entreno y descanso.

## Archivos

| Archivo | Qué hace |
|---|---|
| `motor.js` | Calorías, macros, raciones, cargas posibles con el material y progresión |
| `datos.js` | Alimentos, platos, sesiones base y fuentes |
| `ejercicios.js` | El resto del catálogo de ejercicios y sus figuras |
| `plan.js` | Elige ejercicios, estima el nivel, propone pesos, calienta, estira y relaciona los tres pilares |
| `figuras.js` | Dibuja y anima las figuras |
| `egipto.js` | Balanza, pilares, pirámide y ojo de Horus |
| `entreno.js` | Pestaña Entreno: sesiones y ejercicios propios, prueba de nivel, modo entrenar |
| `app.js` | El resto de pantallas |
| `nube.js` | Copia en la nube opcional |
| `config.js` | Datos del proyecto de Firebase |
| `sw.js` | Uso sin conexión y actualización |

Al publicar cambios, sube el número de `CACHE` en `sw.js`: así los móviles que tengan la app abierta se actualizan solos.

## Copia en la nube

Es opcional. Sin ella, los datos se quedan en el móvil. Las reglas de acceso están en `firestore.rules`; los correos permitidos se escriben solo en la consola de Firebase, nunca aquí.

## Tipografías

Bitter y Fira Sans, con licencia SIL Open Font License 1.1.
