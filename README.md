# Kilo

App instalable de alimentación y ejercicio para dos. Calcula las calorías con Mifflin-St Jeor, propone comidas con gramos y sesiones con el material que hay en casa.

**Dirección:** https://pablozgz7betis-creator.github.io/kilo/

**Este repositorio es público y no contiene datos personales.** Pesos, comidas y entrenos viven en cada móvil y, si se activa, en la copia privada de cada cuenta. No subas aquí copias `kilo-*.json`: el `.gitignore` ya las bloquea.

## Puesta en marcha

1. **GitHub Pages:** Settings > Pages > *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
2. **Instalar:** abre la dirección en Chrome, menú ⋮, *Instalar aplicación*.

## Copia en la nube (opcional)

Sin configurar, la app funciona igual, pero los datos solo están en ese móvil.

1. En Firebase, crea un proyecto y activa **Authentication > Google**.
2. En **Authentication > Configuración > Dominios autorizados**, añade `pablozgz7betis-creator.github.io`.
3. En **Firestore Database**, crea la base de datos en modo producción. En **Reglas**, pega `firestore.rules` con vuestros dos correos y publica.
4. En **Configuración del proyecto > Tus apps > Web**, registra la app y copia el bloque `firebaseConfig` en `config.js`.
5. En la app: Ajustes > Copia en la nube > Entrar con Google.

Cada cuenta ve solo lo suyo. Quien administra el proyecto de Firebase puede ver los datos desde la consola.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `motor.js` | Cálculos: calorías, macros, platos, discos, progresión |
| `datos.js` | Ejercicios, sesiones, alimentos y avisos de embarazo y lactancia |
| `figuras.js` | Figuras animadas |
| `app.js`, `app.css` | Pantallas y aspecto |
| `nube.js`, `config.js` | Copia en la nube |
| `firestore.rules` | Reglas de seguridad: se pegan en Firebase |
| `sw.js`, `manifest.json` | Instalación y uso sin conexión |

Tipografías Anton y Fira Sans, licencia SIL Open Font License 1.1.
