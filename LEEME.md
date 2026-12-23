# Mi huerto

![Modo Riego](docs/captura-riego.webp)

App sin dependencias ni compilación: HTML, CSS y JavaScript normales.

```
index.html              estructura de la página (tarjetas, formularios)
css/estilos.css         colores, tipografía y acomodo (los colores van al inicio)
js/app/                 la app, en orden de carga:
  nucleo.js             utilidades, datos y guardado, sensores, clima, Home Assistant, LUGAR
  foto.js               el huerto sobre la foto: camas, zoom, edición, cambiar foto
  paneles.js            paneles de Riego, General, Salud y detalle de cama
  tablero.js            tarjetas, registro, hojas de zona/cultivo, respaldo, diálogos
  chat.js               "Pregúntale a tu huerto" (solo dentro de Claude)
  arranque.js           catálogo de plantas, migraciones y carga de datos (va al final)
js/vista3d.js           pestaña "Vista 3D y cámaras"
js/metas.js             modo Producción (metas del mes)
js/clima.js             modo Clima y cálculo del sol
js/efectos.js           sonidos
js/vendor/three.min.js  Three.js r128 (local, para que el 3D funcione sin internet)
img/                    foto del huerto (WebP) e íconos
sw.js, manifest.webmanifest   app instalable y sin señal
```

Los archivos de `js/app/` comparten nombres entre sí, así que **el orden de los `<script>` en `index.html` importa**.

## Ubicación
La ubicación del huerto está en un solo lugar: `LUGAR` al inicio de `js/app/nucleo.js` (nombre, estado, latitud, longitud y zona horaria; ahora Culiacán). La usan el clima en vivo, el sol y la vista 3D.

## El sol sobre tu huerto (modo Clima)
Dibujo visto desde arriba con el norte arriba (N, E, S, O) y tu foto del huerto al centro:
- La línea amarilla es el camino del sol del día; las punteadas son el 21 de junio (verano, sale por el este-noreste) y el 21 de diciembre (invierno, sale por el este-sureste).
- El punto amarillo en la orilla es por donde sale y el coral por donde se mete; al lado dice la hora, el rumbo y las horas de luz.
- El sol muestra su rayo y la sombra que hace una planta a esa hora.
- **Hora** y **Fecha** simulan cualquier momento del año; también puedes arrastrar sobre la línea del sol. "Ver el día" lo anima de la salida a la puesta.
- **Tu foto** gira la foto: pon la flechita verde (la parte de arriba de la foto) hacia donde de verdad apunta tu huerto, usando la brújula del celular. Se guarda en `ajustes/orientacion`. Con eso los textos te dicen de qué lado de la foto pega el sol y hacia dónde caen las sombras.

**Sombras en tu foto:** en el modo Clima la foto grande muestra las sombras de cada cama, la casa y el tinaco a la hora elegida (se mueven con el control de Hora), con una brújula en la esquina que marca el norte y de dónde viene el sol. Cada cama dice si tiene ☀ sol, ◑ media sombra o ◐ sombra.
**Horas de sol del día:** la otra capa pinta cada cama según las horas de sol directo que recibe y el panel lista los cultivos que no reciben lo que piden (por ejemplo, tomate 6 h o más; lechuga 4 h). Las alturas de cada cultivo (`ALTO`) y lo que pide cada uno (`PIDE`) están en `js/clima.js`; se supone que una cama mide 1.2 m de ancho.

El cálculo del sol es el de la NOAA (`posSol` y `diaSol` en `js/clima.js`), exacto a un par de minutos.

## Respaldo de tus datos
Fuera de Claude todo se guarda en el navegador. En **Conexiones (engrane) › Respaldo de tus datos**:
- **Exportar respaldo** baja un archivo `huerto-respaldo-AAAA-MM-DD.json` con riegos, cosechas, notas, camas, cámaras, fotos y metas.
- **Importar respaldo** reemplaza los datos actuales por los del archivo (pide confirmación).
- Haz uno cada mes; la lista de Hoy te avisa cuando pasan más de 30 días.

Las fotos que subes se achican a 1800 px (la del huerto) o 1280 px (las de cámaras) para que quepan en el navegador. Si aun así se llena, sale un aviso arriba.

## App instalable (sin señal)
Abierta desde `http://localhost` o desde `https://`, el navegador ofrece "Instalar app". Una vez instalada abre sin internet con la última versión vista. Con internet siempre baja lo más nuevo, así que tus cambios se ven al recargar. Abriendo `index.html` directo (doble clic) o dentro de Claude no se instala, pero todo lo demás funciona.

## Versiones con git
El proyecto está en GitHub: `https://github.com/ArathJacobo061/HuertoApp`. `main` es la versión estable; los cambios se hacen en otra rama y se juntan cuando funcionan.

## El huerto en foto
- Cada cama es un rectángulo sobre la foto, guardado en fracciones (0 a 1), así funciona con cualquier foto.
- **Editar camas:** arrastra en un hueco para dibujar una cama, arrastra una cama para moverla y usa el punto verde de la esquina para cambiar su tamaño. Luego tócala y elige su cultivo.
- **Cambiar foto:** sube la foto aérea de tu huerto real (por ejemplo, tomada con dron o desde una azotea). Después ajusta las camas encima.
- **Barra de áreas:** arriba de la foto, toca una zona, un cultivo o un área para acercarte a ella.
- **Áreas que no son cultivo:** en una cama, "Cambiar cultivo o quitar cama" > Tipo: tinaco, casa, bodega u otra. El tinaco muestra su nivel si agregas un sensor de nivel (por defecto `sensor.riego_huerto_nivel_tinaco`, que aún no está en el YAML).
- **Pantalla completa:** botón abajo a la izquierda de la foto; Esc para salir.
- Al tocar una cama ves su salud, etapa, frutos, humedad, riego y cosecha; todo se guarda.

## Abrirla en VS Code
1. Abre esta carpeta en VS Code (Archivo > Abrir carpeta).
2. Instala la extensión **Live Server** y dale "Go Live", o abre `index.html` en el navegador.

## Datos en tiempo real
- **Clima de Culiacán (Open-Meteo):** se actualiza cada 10 minutos. Funciona al abrir el archivo desde tu compu o desde Home Assistant. Dentro de Claude el navegador bloquea conexiones a otros sitios.
- **Home Assistant (sensores, flujo y válvulas):** en Conexiones (engrane) pon la dirección (por ejemplo `http://homeassistant.local:8123`) y un token de larga duración (Perfil > Seguridad). Se conecta por WebSocket y todo se actualiza al instante; si se cae, reintenta solo (10 s, 20 s… hasta cada 5 min). El token se guarda solo en el navegador.
- **Riegos automáticos:** cuando una válvula pasa de abierta a cerrada, la app anota el riego con sus minutos y litros.
- **Recomendado cuando tengas Home Assistant:** copia `index.html`, `sw.js`, `manifest.webmanifest` y las carpetas `css/`, `js/` e `img/` a la carpeta `/config/www/huerto/` de Home Assistant. Se abre en `http://homeassistant.local:8123/local/huerto/index.html` y puedes agregarla al menú lateral con una tarjeta "Página web".

## Escalable
- **Riego en 4 zonas** según el agua que toma cada planta: 1 Hojas (lechugas, espinaca, cilantro, fresa), 2 Raíces y bulbos (rábano, zanahoria, papa, cebollas), 3 Frutos (tomate, chile, calabacita, pepino) y 4 Frutales. Cada zona tiene su umbral de humedad ("Regar abajo de"), que se cambia al abrir la zona. La configuración de ESPHome y las automatizaciones están en `huerto/home-assistant/`.
- Zonas, cultivos y sensores son datos, no código: usa "+ Zona" y "+ Cultivo" en el huerto, y en cada zona escribe el sensor de humedad y la válvula de Home Assistant.
- Los sensores por defecto son los del YAML de ESPHome (`riego_huerto_*`). Se cambian en Conexiones > Sensores generales.

## Dónde está cada cosa
- Colores: variables al inicio de `css/estilos.css`.
- Guardado: `put` y `del` en `nucleo.js` (en Claude usa su base de datos; fuera, localStorage). Los cambios se dibujan y se guardan juntos (`pedirRender`, `guardarPronto`).
- Huerto en foto: `renderPhoto()` y `bedInfo()` en `foto.js`; `renderSide()` en `paneles.js`. Las etapas por cultivo están en `etapas()`.
- En vivo: `clima()`, `haConnect()` (reintenta solo si se cae), `haTrack()` y `valvula()` en `nucleo.js`. Las válvulas pueden ser `switch.*` o `valve.*`.
- Respaldo: `exportar()` e `importar()` en `tablero.js`.
- Chat: `preguntar()` y `contextoChat()` en `chat.js` (solo funciona dentro de Claude).

Fuera de Claude los datos empiezan con tus 12 cultivos de ejemplo y se guardan en el navegador; los datos de la nube viven en la versión publicada en Claude.

## Pestaña "Vista 3D y cámaras" (`#vista`)
- El huerto en 3D usa tu foto como suelo y levanta cada cama con sus plantas según el cultivo y su avance. Arrastra para girar, rueda para acercar, toca una cama para ver su cámara.
- El sol y el cielo siguen la hora real; el control "Hora" simula otras horas (al final del control vuelve a "ahora"). Las nubes y la lluvia salen del clima cuando hay conexión al clima.
- **Cámaras:** cada cámara va ligada a una cama.
  - *Fotos desde el celular:* toma una foto y queda en el historial de esa cámara. Dentro de Claude, Claude revisa la foto (salud, plagas, madurez) y te ofrece marcar la cama.
  - *Cámara de Home Assistant:* pon la entidad (por ejemplo `camera.huerto_tomates`, de un ESP32-CAM con ESPHome o una cámara IP). Se ve en vivo cuando abres la app desde tu compu o desde Home Assistant.
  - *Simulación:* muestra el acercamiento de la cama en la foto aérea, marcado como simulación.

## Modo Producción (metas del mes)

Uno de los modos de arriba es **Producción**. En Producción la misma foto pinta cada cama según su meta del mes (verde al ritmo, ámbar atrasado, rojo cuando se viene falta de producción) y el panel muestra:

- Cuánto llevas cosechado contra la meta del mes y cuánto te falta por semana.
- Plantas que necesitas produciendo a la vez, cuántas sembrar y cada cuándo.
- Un pronóstico de 12 semanas: lo que ya está sembrado contra lo que necesitas.
- El plan de siembra exacto (cuántas y qué día) para no quedarte corto, y alertas cuando no alcanza.

Para que el pronóstico sea exacto, anota cada siembra en Sembrar o en Mis plantas. Con 3 cosechas o más anotadas en 6 semanas, la app ajusta el rendimiento a lo que dan tus plantas de verdad. Las siembras sugeridas también salen en el Plan de la semana. El código está en `js/metas.js` (los valores de partida de cada cultivo están en `PERFIL`).

**Las tres pestañas de Producción**

Lo plantado vive en un solo lugar: los `lotes` de Mis plantas. Sembrar, Metas, las camas de la foto, el calendario y la lista de Hoy leen de ahí (`siembraDe`, `vivasDe` en `nucleo.js`; `estado`, `cuenta` y `sacar` en `plantas.js`). Al cosechar, lo que se corta una vez (rábano, papa…) sale del inventario; lo que da por semanas sigue hasta que termina su temporada, y entonces la app pide sacarlo. Los días a cosecha también son uno solo: `cultivos/<id>.dias`.

1. **Sembrar** (`js/sembrar.js`): "Ya tengo" y "Me faltan", con las plantas y los árboles. `plan(c)` es la única cuenta de cuántas quieres, cuántas tienes, cuántas faltan y cuántas sembrar ahora; los avisos y el detalle de Metas la usan también. Al tocar una planta se cambia "Quieres tener" (se guarda en `cultivos/<id>.quiero`; en 0 la planta sale de la lista) o se anota la siembra. Sin meta ni número propio se usa lo sugerido para una familia de 4 (`PERFIL`).
2. **Mis plantas** (`js/plantas.js`): el inventario, una casilla por planta con el total de todas sus siembras, árboles incluidos. Los botones de arriba filtran por lugar (semillero, torres, huerto, árboles).
3. **Cosecha**: lo listo, el calendario y las metas.

## Versión limpia (diciembre)

- Tablero en una sola pantalla de compu: foto del huerto + panel. Modos arriba: General, Riego, Clima, Salud, Producción (cada uno con su color de fondo, animaciones y sonidos; la bocina los apaga).
- "+ Anotar" (arriba a la derecha) abre riego, cosecha o nota.
- El engrane abre Conexiones: ahí se pone la dirección y el token de Home Assistant y los nombres de los sensores (incluye `luz` para un sensor de luz).
- Archivos nuevos: `js/clima.js` (modo Clima y sol), `js/efectos.js` (sonidos), `js/metas.js` (producción).
- Pestaña 3D: tocar una cama vuela hacia ella; panel con cámara o foto, "Revisar ahora con IA" (marca plagas, hojas amarillas y frutos en cuadritos), línea de tiempo de fotos, sensores con gráfica de 24 h (se guarda en el navegador), etapa y días para cosechar. Capas Humedad/Salud/Temperatura y foquitos de ESP32 y cámaras (verde conectado, ámbar simulación, rojo sin conexión).
