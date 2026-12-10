import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base relativa: funciona igual en https://usuario.github.io/rebuild-2027/ que en cualquier otra ruta.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
