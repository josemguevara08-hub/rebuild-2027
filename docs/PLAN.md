# Rebuild 2027 · Plan de implementación

Este plan explica qué se captura, dónde se calcula cada métrica y cómo puedes verificarla tú. Cada etapa se puede probar de punta a punta y Ayuda sigue disponible en todas.

## Qué existe hoy (versión publicada)

- App web instalable con React, TypeScript, Vite y Tailwind, publicada en GitHub Pages.
- Almacén local primero (`src/store.ts`): todo se guarda en el teléfono y se sincroniza con Supabase cuando hay sesión. Una sola tabla, `entries`, con RLS probado: cada cuenta solo ve lo suyo.
- Pantallas: Hoy (marcador de 3 fundamentales), Noche, Ayuda (respiración, carta, contactos, plan de seguridad) y Ajustes.
- Al 11 de diciembre no hay cuentas ni registros en el servidor. Lo que hayas registrado vive solo en tu teléfono.

## Modelo de datos

Se sigue usando la tabla `entries` (tipo, id, datos JSON, borrado, fecha de cambio). Lo nuevo es separar tres cosas que antes vivían juntas.

| Tipo | Qué guarda | Por qué |
|---|---|---|
| `habit` | La definición de cada tarjeta: nombre, ícono, color, medida, meta, razón, versión mínima, señal, si forma parte del plan | Cambiar una razón o una meta no toca la historia |
| `schedule` | La programación de un hábito con fecha de inicio y de fin: días, hora | Si cambias de 5 a 3 sesiones, las fechas anteriores se siguen evaluando con el plan de su momento |
| `event` | Cada registro real: hábito, fecha local efectiva, instante de captura, valor, unidad, origen y nota | Todas las vistas leen de aquí |
| `item` | Pendientes libres de Mi día, como «Junta de ventas» | No son hábitos y no cuentan en Analíticos |

**Un registro, una vez.** Los hábitos de sí o no usan un id fijo, `hábito:fecha`. Dos toques por error, reabrir la app o reintentar la sincronización escriben sobre el mismo registro. El agua usa un id por toma, porque dos tomas iguales son reales. Deshacer marca el evento como borrado, y ese borrado también se sincroniza.

**Fecha efectiva.** «Anoche» y el cierre del día se guardan con la fecha de la noche, aunque los registres a la mañana siguiente.

## Métricas: dónde se calculan

Todo se calcula en un solo archivo, `src/metrics.ts`, con funciones puras: los mismos datos siempre dan el mismo resultado. Mi día, Hábitos, el calendario y Analíticos llaman a esas funciones, así que no pueden contradecirse.

| Métrica | Definición |
|---|---|
| Estado de un hábito en un día | `cumplido`, `parcial`, `omitido`, `sin registro`, `descanso` o `no programado` |
| Cumplido | Sí o no: hay registro. Agua: la suma de tomas en ml llega a la meta. Mi decisión: «mantuve». Ejercicio: sesión completa o mínima |
| Parcial | Agua por debajo de la meta, Mi decisión con episodio |
| Sin registro | El día no tiene ninguna captura. Nunca cuenta como fallado |
| Omitido | El día tiene capturas, pero no la de ese hábito programado |
| Ventana de N días | Por hábito: oportunidades programadas, cumplidas, parciales, omitidas y sin registro. La cobertura se reporta aparte |

**Cómo verificarlo tú.** Las pruebas en `src/metrics.test.ts` usan datos ficticios con resultado conocido. Corre `npm test` y lee los casos: cada uno dice qué entra y qué debe salir.

## Migración de tus datos actuales

Es versionada y repetible. Antes de tocar nada guarda una copia de respaldo en el teléfono y no borra los registros viejos: solo agrega eventos nuevos.

| Antes | Después |
|---|---|
| No fap limpio o caí | Mi decisión: mantuve o episodio, con los detonantes en la nota |
| Registré en MyFitnessPal y honestidad | Comer bien, registrado sin criterio de rango, porque registrar no demuestra calidad nutricional |
| Agua en vasos | Agua en vasos, sin convertir a ml porque no consta el tamaño. No cuenta para la meta de 3.5 L |
| Ejercicio con tipo y minutos | Ejercicio, con modalidad y minutos |
| Meditar, journaling, skin care y Buddy | Sus tarjetas, con la fecha original |
| Leer | Libros, actividad sin título conocido |
| Cel fuera del cuarto, check-in, noche y llegada | Se conservan tal cual en el historial |

Las metas nuevas solo se aplican de hoy en adelante.

## Etapas

1. **Recorrido de punta a punta (esta entrega).** Modelo de datos, migración, métricas con pruebas, Inicio con sus tres modos, Mi día (línea de tiempo con nudos, agua, pendientes libres, deshacer y mes), Hábitos (las 14 tarjetas con detalle), Calendario, Analíticos local (gráfica de 14 días y tabla por hábito), Ayuda, Perfil, Ajustes y Kiara animada.
2. **Las 14 experiencias completas.** Detalles por tarjeta (terapia con citas y reprogramación, Camila, libros, francés, diario privado, agradecimientos), editar la programación conservando la historia y privacidad por módulo.
3. **Claude y alertas.** Una función autenticada en Supabase (Edge Function) que guarda la clave de Anthropic del lado del servidor y solo recibe conteos y fechas de los módulos que autorices. Avisos con regla de «se repitió dos veces», cálculo visible y controles para corregir, posponer o silenciar.
4. **Notificaciones.** Se revisan en tu iPhone con la app instalada.

## Pruebas de aceptación de la etapa 1

- Registro 700 ml desde Mi día y 250 ml desde Agua: veo 0.95 L en las dos pantallas, también después de recargar. Al llegar a 3.5 L aparece el punto del calendario. Si deshago una toma y quedo debajo, el punto desaparece y se conserva el parcial.
- Cierro Mi decisión desde Mi día, lo corrijo desde su tarjeta y el calendario y la ventana de 30 días reflejan la corrección una sola vez. Un día vacío dice «Sin registro».
- Marco dos veces el mismo hábito con doble toque y reimporto la misma copia: sigue habiendo un solo registro.
- Un día sin capturas y un día de descanso se leen distinto en el calendario.
- Ayuda abre en modo avión una vez instalada la app.
