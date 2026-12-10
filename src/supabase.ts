import { createClient } from '@supabase/supabase-js'

// Solo la URL y la clave publishable: están pensadas para vivir en el navegador.
// Lo que protege los datos es RLS (ver supabase/schema.sql). NUNCA la clave secreta aquí.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase = url && key ? createClient(url, key) : null
