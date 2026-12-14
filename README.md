# Mosaico · Reservas de Aralia

[Jugar](https://josesalgr.github.io/mosaico-play/?v=balance22).

Juego educativo de José Salgado-Rojas sobre selección de reservas: cumplir metas de representación al menor coste y medir tu distancia a un MILP con los mismos datos, costes y metas.

Pulsa una zona para comprarla; vuelve a pulsarla para retirarla. Comprobar destaca el ahorro respecto al intento anterior y los créditos que faltan para el mínimo, sin enseñar la red óptima. El primer intento completo sirve de referencia; un intento más caro indica sobrecoste y las redes incompletas no reciben una mejora de eficiencia. Repetir la comprobación sin cambios mantiene el resultado, también al recargar. Puedes seguir probando, pedir pistas parciales o revelar voluntariamente la comparación completa. El cronómetro personal es opcional, sin cuenta atrás ni límite de intentos.

Cuatro especies en tres misiones. En la primera hay seis zonas y la meta es una presencia por especie. En la segunda recibes una red de doce zonas con un coste inicial de 24 créditos en las reservas compradas. Bájalo a 20 o menos manteniendo dos presencias por especie. En ambas, 1 representa presencia y 0 ausencia.

En la tercera misión juegas en las mismas doce zonas con probabilidades ficticias de presencia y una meta de dos zonas ocupadas en promedio por especie. Para evaluar el plan, se suman los porcentajes de las zonas seleccionadas. Al cerrar el plan se revela un mismo censo simulado para las dos redes. El mapa resalta las especies observadas en las zonas compradas y el marcador destaca las metas que pasan de cumplidas en la previsión a pendientes en el censo. El coste mínimo se calcula con las probabilidades.

La selección, las comprobaciones y el censo se guardan en el navegador. Las partidas anteriores se guardan por separado porque cambian los datos y las metas. La preferencia del cronómetro se conserva.

## Atribuciones

Incluye glpk.js 5.0.0 (GLPK en WebAssembly), bajo licencia GPL-3.0, conservada en vendor/LICENSE. Fuente de la dependencia: https://github.com/jvail/glpk.js.
