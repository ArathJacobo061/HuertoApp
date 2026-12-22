# Mi huerto

App sin dependencias ni compilación, en tres archivos:

- `index.html`: la estructura de la página (tarjetas, formularios).
- `css/estilos.css`: colores, tipografía y acomodo.
- `js/app.js`: datos, el huerto sobre la foto, clima, Home Assistant y chat.
- `js/vista3d.js`: la pestaña "Vista 3D y cámaras" (usa Three.js r128 desde cdnjs).
- `img/huerto-ejemplo.jpg`: la foto de ejemplo del huerto.

Mantén las carpetas `css/`, `js/` e `img/` junto a `index.html`.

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
- **Clima de Mazatlán (Open-Meteo):** se actualiza cada 10 minutos. Funciona al abrir el archivo desde tu compu o desde Home Assistant. Dentro de Claude el navegador bloquea conexiones a otros sitios.
- **Home Assistant (sensores, flujo y válvulas):** en la tarjeta Conexiones pon la dirección (por ejemplo `http://homeassistant.local:8123`) y un token de larga duración (Perfil > Seguridad). Se conecta por WebSocket y todo se actualiza al instante. El token se guarda solo en el navegador.
- **Riegos automáticos:** cuando una válvula pasa de abierta a cerrada, la app anota el riego con sus minutos y litros.
- **Recomendado cuando tengas Home Assistant:** copia `index.html` y las carpetas `css/`, `js/` e `img/` a la carpeta `/config/www/huerto/` de Home Assistant. Se abre en `http://homeassistant.local:8123/local/huerto/index.html` y puedes agregarla al menú lateral con una tarjeta "Página web".

## Escalable
- **Riego en 4 zonas** según el agua que toma cada planta: 1 Hojas (lechugas, espinaca, cilantro, fresa), 2 Raíces y bulbos (rábano, zanahoria, papa, cebollas), 3 Frutos (tomate, chile, calabacita, pepino) y 4 Frutales. Cada zona tiene su umbral de humedad ("Regar abajo de"), que se cambia al abrir la zona. La configuración de ESPHome y las automatizaciones están en `huerto/home-assistant/`.
- Zonas, cultivos y sensores son datos, no código: usa "+ Zona" y "+ Cultivo" en el huerto, y en cada zona escribe el sensor de humedad y la válvula de Home Assistant.
- Los sensores por defecto son los del YAML de ESPHome (`riego_huerto_*`). Se cambian en Conexiones > Sensores generales.

## Dónde está cada cosa en `js/app.js`
- Colores: variables al inicio de `css/estilos.css`.
- Guardado: `put` y `del` (en Claude usa su base de datos; fuera, localStorage).
- Huerto en foto: `renderPhoto()`, `renderSide()` y `bedInfo()`. Las etapas por cultivo están en `etapas()`.
- En vivo: `clima()`, `haConnect()`, `haTrack()`.
- Chat: `preguntar()` y `contexto()` (solo funciona dentro de Claude).

Fuera de Claude los datos empiezan con tus 12 cultivos de ejemplo y se guardan en el navegador; los datos de la nube viven en la versión publicada en Claude.

## Pestaña "Vista 3D y cámaras" (`#vista`)
- El huerto en 3D usa tu foto como suelo y levanta cada cama con sus plantas según el cultivo y su avance. Arrastra para girar, rueda para acercar, toca una cama para ver su cámara.
- El sol y el cielo siguen la hora real; el control "Hora" simula otras horas (al final del control vuelve a "ahora"). Las nubes y la lluvia salen del clima cuando hay conexión al clima.
- **Cámaras:** cada cámara va ligada a una cama.
  - *Fotos desde el celular:* toma una foto y queda en el historial de esa cámara. Dentro de Claude, Claude revisa la foto (salud, plagas, madurez) y te ofrece marcar la cama.
  - *Cámara de Home Assistant:* pon la entidad (por ejemplo `camera.huerto_tomates`, de un ESP32-CAM con ESPHome o una cámara IP). Se ve en vivo cuando abres la app desde tu compu o desde Home Assistant.
  - *Simulación:* muestra el acercamiento de la cama en la foto aérea, marcado como simulación.

## Modo Producción (metas del mes)

Arriba de la foto hay dos modos: **Estado** (salud, riego, etapas) y **Producción**. En Producción la misma foto pinta cada cama según su meta del mes (verde al ritmo, ámbar atrasado, rojo cuando se viene falta de producción) y el panel muestra:

- Cuánto llevas cosechado contra la meta del mes y cuánto te falta por semana.
- Plantas que necesitas produciendo a la vez, cuántas sembrar y cada cuándo.
- Un pronóstico de 12 semanas: lo que ya está sembrado contra lo que necesitas.
- El plan de siembra exacto (cuántas y qué día) para no quedarte corto, y alertas cuando no alcanza.

Para que el pronóstico sea exacto, anota lo que ya tienes sembrado ("Ya tengo sembrado") y cada siembra nueva ("Sembré"). Con 3 cosechas o más anotadas en 6 semanas, la app ajusta el rendimiento a lo que dan tus plantas de verdad. Las siembras sugeridas también salen en el Plan de la semana. El código está en `js/metas.js` (los valores de partida de cada cultivo están en `PERFIL`).

## Versión limpia (diciembre)

- Tablero en una sola pantalla de compu: foto del huerto + panel. Modos arriba: General, Riego, Clima, Salud, Producción (cada uno con su color de fondo, animaciones y sonidos; la bocina los apaga).
- "+ Anotar" (arriba a la derecha) abre riego, cosecha o nota.
- El engrane abre Conexiones: ahí se pone la dirección y el token de Home Assistant y los nombres de los sensores (incluye `luz` para un sensor de luz).
- Archivos nuevos: `js/clima.js` (modo Clima y sol), `js/efectos.js` (sonidos), `js/metas.js` (producción).
- Pestaña 3D: tocar una cama vuela hacia ella; panel con cámara o foto, "Revisar ahora con IA" (marca plagas, hojas amarillas y frutos en cuadritos), línea de tiempo de fotos, sensores con gráfica de 24 h (se guarda en el navegador), etapa y días para cosechar. Capas Humedad/Salud/Temperatura y foquitos de ESP32 y cámaras (verde conectado, ámbar simulación, rojo sin conexión).
