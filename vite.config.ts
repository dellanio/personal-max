import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  build: {
    manifest: true,
    // Reuse the math and geometry library across viewer edits. Both chunks stay lazy.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'motion-core', test: /\/three\/build\/three\.core\.js$/ }],
        },
      },
    },
  },
  plugins: [react()],
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key}',
        '**/.git/**',
        '**/data/**',
        '**/*.sqlite*',
        '**/models/**',
        '**/test-results/**',
      ],
    },
    proxy: { '/api': 'http://localhost:3000', '/uploads': 'http://localhost:3000' },
  },
})
