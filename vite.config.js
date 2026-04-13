import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './', // 👉 ¡Esta línea es la magia para que Moodle encuentre tu CSS!
  plugins: [
    react(),
    tailwindcss(),
  ],
})