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

La pose sentada está separada en capas (`public/kiara/rig/`): cuerpo, nuca, oreja doblada, oreja arriba y cabeza; los ojos se dibujan encima en SVG para moverlos y parpadear. `src/Kiara.tsx` la anima con GSAP: respira, parpadea a intervalos irregulares, mueve una oreja de vez en cuando y, al tocarla, mira hacia el punto, levanta la oreja y ladea la cabeza, o se acerca a olfatear. Con «Reducir movimiento» o con Kiara quieta en Ajustes no se mueve.

Para regenerar las capas: `python3 tools/kiara-rig/build.py` con la hoja de personaje como `hoja-kiara.png` en esa carpeta.
