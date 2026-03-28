import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
    },
    server: {
        port: 4000,
        strictPort: true,
    },
    test: {
        globals: true,
        environment: 'node',
        setupFiles: ['./src/lib/ai/__tests__/vitest.setup.js'],
    }
})
