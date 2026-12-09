import { pushAssets } from './push-config.mjs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => ({
  plugins: [
    pushAssets(loadEnv(mode, process.cwd(), 'VITE_')),
    react(),
    tailwindcss(),
  ],
}))