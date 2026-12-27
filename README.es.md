<img src="icons/logo.svg" width="112" alt="Conejo dormido dentro de una media luna">

# Madriguera

[English](README.md) | **Español**

Una pestaña nueva privada y acogedora para Brave y Chrome, con el espíritu de los escritorios de Arch Linux y r/unixporn y la paleta Catppuccin Mocha.

by **@dreamofdeathz**

![Madriguera con acento lavanda sobre una ciudad de noche](docs/captura.es.jpg)

## Qué incluye

- **Reloj y salvapantallas.** A los 5 minutos sin actividad solo queda el reloj sobre tu fondo.
- **Buscador.** DuckDuckGo, Brave Search, Startpage, Mojeek, Qwant, tu instancia de SearXNG o los motores que añadas.
- **Favoritos.** Tus marcadores del navegador, que puedes ocultar, ordenar, renombrar o cambiar de icono sin modificar los originales.
- **Música.** Reproduce tus archivos locales, incluso al cambiar de pestaña, o controla tu pestaña de YouTube Music.
- **Clima.** Con Open-Meteo. Viene apagado.
- **Pomodoro.** Avisa aunque cierres la pestaña.
- **Fondos.** Tus fotos y videos, fijos o en rotación.
- **14 colores de acento.** También tiñen las carátulas.

| | |
|---|---|
| ![Acento melocotón sobre una calle japonesa y el monte Fuji](docs/captura-fuji.es.jpg) | ![Salvapantallas con el reloj en grande](docs/salvapantallas.es.jpg) |

## Instalar

1. Pulsa **Code** y luego **Download ZIP**.
2. Descomprime el ZIP en una carpeta que no vayas a borrar.
3. Abre `brave://extensions` o `chrome://extensions` y activa el **Modo de desarrollador**.
4. Pulsa **Cargar descomprimida** y elige la carpeta que contiene `manifest.json`.
5. Abre una pestaña nueva. Si el navegador pregunta, conserva el cambio.

Necesita Chromium 116 o posterior. Debería funcionar en otros navegadores basados en Chromium, aunque Vivaldi y Opera gestionan la pestaña nueva a su manera.

La interfaz sale en español o en inglés según tu navegador. Puedes cambiarla en **Ajustes > Aspecto > Idioma**.

### Actualizar

Copia los archivos nuevos encima de los antiguos y pulsa el botón de recargar en la página de extensiones. No la elimines: se borrarían tus ajustes, fondos y música.

### YouTube Music

En el panel de música elige **YouTube Music**, pulsa **Conectar** y acepta el permiso. La música suena en su propia pestaña, que debe seguir abierta. Dale a reproducir una vez dentro de ella para que el navegador permita el sonido.

## Atajos

| Atajo | Acción |
|---|---|
| `!d` `!b` `!s` `!m` `!q` `!x` antes de la búsqueda | Usar DuckDuckGo, Brave, Startpage, Mojeek, Qwant o SearXNG una vez |
| `Alt` + `↑` / `↓` en el buscador | Cambiar de motor |
| `Ctrl` + `Intro` | Abrir el resultado en otra pestaña |

## Privacidad

Los ajustes, fondos, canciones y favoritos se guardan en tu navegador. No hay cuentas, estadísticas ni código externo.

| Conexión | Cuándo ocurre | Qué recibe |
|---|---|---|
| `api.open-meteo.com` | Solo si activas el clima, una vez por hora como máximo | Tu IP y unas coordenadas redondeadas a unos 11 km |
| Tu pestaña de YouTube Music | Solo si la conectas | Lo mismo que cuando la usas sin la extensión |

La política de seguridad de `manifest.json` impide que la página se conecte a cualquier otro servidor. Al buscar o abrir una web, ese sitio recibe tu visita como siempre.

### Permisos

| Permiso | Para qué |
|---|---|
| `bookmarks` | Leer tus marcadores; nunca los modifica |
| `favicon` | Mostrar los iconos que el navegador ya tiene guardados |
| `storage`, `unlimitedStorage` | Guardar ajustes, fondos y música en tu equipo |
| `offscreen` | Que la música siga al cambiar de pestaña |
| `alarms`, `notifications` | Avisos del pomodoro |
| `scripting` y acceso a `music.youtube.com` | Controlar YouTube Music. El acceso al sitio es opcional |

## Desarrollo

JavaScript, HTML y CSS sin dependencias ni compilación. Edita los archivos y recarga la extensión.

Los textos están en español en el código y su versión en inglés está en `js/i18n.js`.

## Apoya el proyecto

Madriguera es gratis. Si te gusta, puedes apoyarla con una donación:

**Monero (XMR)**

```
49LuJ26kzRfg3AgWE7q4ZWCUMuzDhYuNUYHdWjwyUEcXXwLUKMfkSJD1in82sLPxj51kxSVNt64LxJ15iCcxPdqi8aqy7Fv
```

**Bitcoin (BTC)**

```
bc1qn2as3hgqsdpjezt82ms04umr7ghk4wx87tvd04
```

## Licencia y créditos

El código usa la licencia [MIT](LICENSE). Estos recursos tienen la suya:

- Fotos de fondo de [Gregoire Jeanneau](https://unsplash.com/photos/5aN_QNPSIdA) y [Runda Choo](https://unsplash.com/photos/80X5zicF420), con la [licencia de Unsplash](https://unsplash.com/license).
- Tipografía [JetBrains Mono](https://www.jetbrains.com/lp/mono/), con licencia [OFL](fonts/OFL.txt).
- Paleta [Catppuccin](https://catppuccin.com/) Mocha.
- Datos del clima de [Open-Meteo](https://open-meteo.com/), con licencia CC BY 4.0.

Proyecto independiente, sin relación con Brave, Google ni YouTube.
