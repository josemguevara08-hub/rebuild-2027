# Rebuild 2027

App personal para levantarme cada día y hacer lo que me toca. Se instala en el iPhone desde Safari («Agregar a inicio»), abre en pantalla completa y funciona sin internet.

## Etapa 1 (esta versión)

| Pantalla | Qué tiene |
|---|---|
| **Hoy** | Saludo y Kiara, marcador de los 3 fundamentales (no fap, cel fuera del cuarto, comida en MyFitnessPal con honestidad), tip contextual, días limpios en 30, check-in y extras (agua, ejercicio, meditar, leer, journaling, skin care, Buddy) |
| **Noche** | Llegada a casa en 3 pasos, qué hacer si la noche se tuerce, registro de anoche (error → causa → sistema) y patrones de 14 días |
| **Ayuda** | Botón discreto arriba. 911 y Línea de la Vida, respiración 4-6, tu carta, a quién llamar y plan de seguridad. Disponible sin internet, tono sereno |
| **Ajustes** | Cuenta y respaldo, pasos de llegada, tips de terapia, exportar e importar |

**Próximas etapas:** Diario (journaling y lecturas), Camila, Panel con dashboard y Plan 2027, y notificaciones.

## Identidad

Bitácora de entrenamiento: papel kraft y plumón de día, grafito de noche desde las 7 pm. Gochi Hand (la letra de plumón de los créditos de Adventure Time) solo en títulos y números grandes; Barlow para todo lo demás. Acento naranja de seguridad, verde para lo cumplido y ladrillo para lo fallado. Kiara, la schnauzer, en el saludo. Para pruebas: `?modo=dia` o `?modo=noche`.

## Reglas de diseño

- No fap se cuenta como días limpios en 30, nunca como racha que vuelve a cero.
- Sin calorías en la app: viven en MyFitnessPal. Sin finanzas: viven en Buddy.
- Ayuda y crisis hablan en calma, sin groserías ni chistes.

## Infraestructura

- **Local primero:** todo se guarda en el dispositivo y se sincroniza con Supabase si hay sesión.
- **Supabase:** proyecto `rebuild-2027`, tabla `entries` con RLS (`supabase/schema.sql`). Cada usuario solo ve sus filas; los anónimos no ven nada.
- **Claves:** `.env.production` tiene solo la URL y la clave *publishable*, públicas por diseño. La secreta nunca va aquí.
- **Publicación:** cada push a `main` compila y publica en la rama `gh-pages` (GitHub Actions).

```bash
npm install
npm run dev
```

## Límites

Esta app no sustituye a una profesional de salud mental. En una emergencia: **911** o **Línea de la Vida 800 911 2000**.

## Kiara

Es su dibujo, animado cuadro por cuadro a partir de la hoja de personaje con sus ocho ángulos. Los cuadros están en `public/kiara/` (caminar, sentarse, ladear, parpadeo, jadear, dormir, beber) y `kiara.json` dice dónde está cada uno.

- `src/kiara/sprites.ts`: carga los cuadros y decide cómo pasa de una postura a otra.
- `src/kiara/mundo.ts`: su cuarto en 3D con three.js (se descarga solo en Inicio).
- `src/Kiara.tsx`: el cuarto y la Kiara chica que acompaña en las demás secciones.

Con «Reducir movimiento» o con Kiara quieta en Ajustes no se mueve. `tools/kiara/` tiene los scripts que quitan el fondo verde y arman las hojas; los videos no se versionan.
