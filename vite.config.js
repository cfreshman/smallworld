import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'production-react',
      apply: 'build',
      enforce: 'pre',
      config() {
        process.env.NODE_ENV = 'production';
      },
      generateBundle(_options, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type === 'chunk' && file.code.includes('Download the React DevTools for a better development experience')) {
            this.error('Development React was included in a production build');
          }
        }
      },
    },
    react(),
  ],
  base: './',
  server: {
    port: 5840,
  }
})
