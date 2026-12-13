# Mosaico · Reservas de Aralia

[Jugar](https://josesalgr.github.io/mosaico-play/?v=progreso14).

Juego educativo de José Salgado-Rojas sobre selección de reservas: cumplir metas de hábitat al menor coste y medir tu distancia a un MILP con los mismos datos, costes y metas.

Pulsa una zona para comprarla; vuelve a pulsarla para retirarla. Comprobar destaca el ahorro respecto al intento anterior y los créditos que faltan para el mínimo, sin enseñar la red óptima. El primer intento completo sirve de referencia; un intento más caro indica sobrecoste y las redes incompletas no reciben una mejora de eficiencia. Repetir la comprobación sin cambios mantiene el resultado, también al recargar. Puedes seguir probando, pedir pistas parciales o revelar voluntariamente la comparación completa. El cronómetro personal es opcional, sin cuenta atrás ni límite de intentos.

Tres misiones: tutorial de 6 zonas; complementariedad en 8; incertidumbre de hábitat. Son los antiguos niveles 1, 2 y 5, ahora numerados 1, 2 y 3. Los dos últimos comparten exactamente el mismo mapa de 8 zonas. El tercero incorpora nuevos precios, metas e intervalos. Las partidas compatibles del antiguo nivel 5 se conservan. Costes y aportes se integran en los polígonos, sin tarjetas opacas ni identificadores visibles.

En la última misión los rangos aparecen en el mapa. Cerrar plan y revelar censo congela ambas redes y las evalúa con el mismo censo, manteniendo oculta la red de referencia hasta que decidas verla. El mapa muestra previsión → censo y cambios con signo. El MILP optimiza con las estimaciones y no garantiza cumplir las metas bajo todos los escenarios.

El progreso, las comprobaciones, las ayudas y el censo se guardan localmente. De versiones anteriores se recupera el tutorial compatible; las redes antiguas no se asignan a los nuevos retos. Datos y geografía ficticios: las cantidades representan hábitat acreditado, no individuos ni garantía de persistencia poblacional. El modelo y sus supuestos se explican dentro del juego.

## Atribuciones

Incluye glpk.js 5.0.0 (GLPK en WebAssembly), bajo licencia GPL-3.0, conservada en vendor/LICENSE. Fuente de la dependencia: https://github.com/jvail/glpk.js.
