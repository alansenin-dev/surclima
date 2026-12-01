# SurClima — Centro meteorológico del sur de Mendoza

Sitio web estático (HTML, CSS y JavaScript) para San Rafael, General Alvear y Malargüe. No requiere servidor propio, base de datos, API key ni instalación de software.

## Archivos

- `index.html`: estructura de la página.
- `styles.css`: diseño adaptable a celular y computadora.
- `app.js`: consulta de pronósticos, indicadores orientativos, radar y mapa.

## Datos y servicios

- **Open-Meteo**: condiciones actuales y pronóstico diario/horario. El uso gratuito está destinado a proyectos no comerciales y requiere atribución. Revisá sus condiciones vigentes antes de usar el sitio comercialmente: https://open-meteo.com/en/terms
- **RainViewer**: mosaicos de radar reciente (imágenes históricas, no pronóstico futuro). Uso gratuito personal/educativo y atribución: https://www.rainviewer.com/api.html
- **NOAA / CIRA GOES-19**: animación satelital regional GeoColor. Crédito CIRA/NOAA: https://www.star.nesdis.noaa.gov/goes/sector_band.php?band=GEOCOLOR&length=12&sat=G19&sector=ssa
- **OpenStreetMap / CARTO**: cartografía base y atribuciones incluidas en el mapa.
- **SMN**: enlace a avisos oficiales: https://www.smn.gob.ar/alertas

## Límites importantes de esta versión

1. Los indicadores de riesgo son reglas sencillas aplicadas al pronóstico de Open-Meteo. No son alertas oficiales, no detectan granizo y no predicen con certeza dónde impactará una tormenta.
2. El radar depende de la disponibilidad de los radares que alimentan RainViewer. La cobertura sobre el sur de Mendoza puede ser limitada; la falta de ecos no demuestra que no haya precipitación.
3. La animación NOAA muestra una región amplia de Sudamérica austral, no una imagen de alta resolución exclusiva de San Rafael. Si el proveedor bloquea la inserción dentro de la página, usar el enlace “Abrir satélite directamente”.
4. Esta web estática no envía notificaciones push cuando está cerrada ni ejecuta vigilancia en segundo plano. Las actualizaciones se realizan mientras la página está abierta.
5. Los servicios externos pueden cambiar sus condiciones, límites, URLs o disponibilidad. No se garantiza disponibilidad permanente.

## Publicar gratis con GitHub Pages

1. Crear una cuenta gratuita en https://github.com/ si todavía no tenés una.
2. En GitHub, pulsar **New repository**.
3. Ponerle como nombre `surclima`, elegir **Public** y crear el repositorio.
4. Dentro del repositorio, pulsar **Add file → Upload files**.
5. Arrastrar `index.html`, `styles.css`, `app.js` y `README.md` (no subir la carpeta comprimida: primero extraer el ZIP).
6. Pulsar **Commit changes**.
7. Ir a **Settings → Pages**.
8. En **Build and deployment**, elegir **Deploy from a branch**.
9. En Branch elegir **main** y carpeta **/(root)**. Pulsar **Save**.
10. Esperar unos minutos. La dirección será `https://TU-USUARIO.github.io/surclima/`.

GitHub Pages ofrece alojamiento estático gratuito para repositorios públicos, sujeto a sus límites y condiciones: https://docs.github.com/pages/getting-started-with-github-pages

## Probar antes de publicar

La forma más sencilla es subirlo a GitHub Pages y abrir la URL. También podés abrir `index.html` directamente en Chrome, pero algunas funciones externas pueden comportarse distinto al usar `file://`.

## Personalización

- Coordenadas y nombres: objeto `TOWNS` al comienzo de `app.js`.
- Umbrales orientativos: función `renderAlerts()` en `app.js`.
- Diseño: `styles.css`.
