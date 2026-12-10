# Rebuild 2027

App personal para levantarme cada día y hacer lo que me toca. Se instala en el iPhone desde Safari («Agregar a inicio»), abre en pantalla completa y funciona sin internet.

## Etapa 1 (esta versión)

| Pantalla | Qué tiene |
|---|---|
| **Hoy** | Kiara te saluda según la hora. Los 3 fundamentales para ganar el día (no fap, cel fuera del cuarto, comida en MyFitnessPal con honestidad), tip contextual, días limpios en 30, check-in, extras (agua, ejercicio, meditar, leer, journaling, skin care, Buddy) y botón de Modo bajón |
| **Noche** | Llegada a casa en 3 pasos, qué hacer si la noche se tuerce, registro de anoche (error → causa → sistema) y patrones de 14 días |
| **Bajón** | Respiración 4-6, carta de tu yo bueno, a quién llamar y salida a Seguridad. Tono calmado, sin groserías |
| **Seguridad** | Plan de seguridad personal, siempre visible arriba y disponible sin internet. 911 y Línea de la Vida 800 911 2000 |
| **Ajustes** | Cuenta y respaldo, pasos de llegada, tips de terapia, exportar e importar |

**Próximas etapas:** Diario (journaling y lecturas), Camila, Panel con dashboard y Plan 2027, y notificaciones.

## Identidad

Inspirada en el espíritu de Adventure Time, con diseño original: Tierra de Ooo de 7 am a 7 pm y noche morada después. Letra de plumón (Gochi Hand) para títulos y botones, Patrick Hand para textos; bordes, sombras y a Kiara se les aplica un filtro de trazo a mano, y las etiquetas van en listones. Kiara, schnauzer sal y pimienta, es la mascota. Para pruebas se puede forzar el modo con `?modo=dia` o `?modo=noche`.

## Reglas de diseño

- No fap se cuenta como días limpios en 30, nunca como racha que vuelve a cero.
- Sin calorías en la app: viven en MyFitnessPal. Sin finanzas: viven en Buddy.
- Seguridad, Modo bajón y crisis hablan en calma, sin groserías ni chistes.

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
