# Mosaico · El reto de conservar

Versión web del prototipo educativo de José Salgado-Rojas.

[Jugar a Mosaico](https://josesalgr.github.io/mosaico-play/).

## Explora el paisaje

Un mapa continuo con río, bosque, estepa y mosaico agrario. Selecciona una especie para ver su distribución; pulsa una parcela para conocer su hábitat y elige una acción por separado. El reto de restauración permite explorar el hábitat potencial antes de intervenir.

Protege parcelas, restaura hábitats y compara tu plan con un modelo de programación entera resuelto con GLPK en tu navegador.

Los datos son ficticios. El juego incluye información sobre sus supuestos y reglas.

## Atribuciones

Este despliegue incluye glpk.js 5.0.0 (GLPK en WebAssembly), bajo licencia GPL-3.0. La licencia se conserva en `vendor/LICENSE`. El código fuente original de esta dependencia está en https://github.com/jvail/glpk.js.

## Paisaje con vida

Fauna y plantas animadas ilustran la presencia de especies. Proteger señaliza una reserva y restaurar recupera visualmente vegetación, flores y zonas húmedas. La recuperación muestra el horizonte de diez años del modelo; los personajes no representan abundancias poblacionales.

## Acciones sobre el mapa

Arrastra «Proteger», «Restaurar» o «Retirar» desde la barra superior hasta una parcela. Verás las zonas válidas y el coste antes de soltar. Restaurar está disponible en el reto 2, sobre terreno degradado. Soltar fuera cancela sin modificar el plan. También puedes pulsar una ficha y después una zona, o usar 1/2/3 y Enter. Escape cancela; Deshacer revierte la última intervención.

## Mapa ampliado

Mapa a todo el ancho, sin panel lateral de acciones. Una barra superior mantiene visibles el coste y las metas de las cuatro especies mientras te desplazas. Pulsa una especie para explorar su distribución y «Ver todas» para restablecer el paisaje.
