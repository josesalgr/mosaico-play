# Mosaico · Reservas de Aralia

[Jugar](https://josesalgr.github.io/mosaico-play/?v=compra12).

Juego educativo de José Salgado-Rojas sobre selección de reservas: cumplir metas de hábitat al menor coste y comparar tu red con un MILP que usa los mismos datos, costes y metas.

Cinco misiones: tutorial de 6 zonas; combinación de reservas en 18; nuevos costes; metas más exigentes; incertidumbre de hábitat. Las cuatro últimas comparten exactamente el mismo mapa de 18 zonas. Se ha sustituido la ronda de 42 zonas. Puedes probar tu red anterior al comenzar los nuevos retos.

Coste y aportes se dibujan dentro de cada polígono, sin tarjetas opacas ni identificadores visibles. Pulsa una zona para comprarla y vuelve a pulsarla para retirarla. La moneda dorada confirma la compra; el coste y las metas permanecen visibles. También puedes usar Tab y Enter o Espacio, y Deshacer. La comparación explica qué reservas se mantienen, se retiran e incorporan y cuánto se ahorra. Se reconoce cuando el jugador encuentra el óptimo.

En la última misión, los aportes son estimaciones con intervalos consultables en Ver aportes. Tras confirmar, se conservan ambos planes y se revela un mismo censo para evaluarlos. El resultado distingue el mínimo previsto del cumplimiento con el censo, y permite alternar ambos datos en el mapa. Recargar mantiene el censo y las dos redes; Repetir misión inicia otro intento. El MILP optimiza con las estimaciones y no garantiza cumplir las metas bajo todos los escenarios.

El progreso se guarda localmente. Se recuperan las dos partidas anteriores compatibles; la antigua red de 42 zonas no se asigna a un reto nuevo. Datos y geografía ficticios: las cantidades representan hábitat acreditado, no individuos ni garantía de persistencia poblacional. El modelo y sus supuestos se explican dentro del juego.

## Atribuciones

Incluye glpk.js 5.0.0 (GLPK en WebAssembly), bajo licencia GPL-3.0, conservada en vendor/LICENSE. Fuente de la dependencia: https://github.com/jvail/glpk.js.
