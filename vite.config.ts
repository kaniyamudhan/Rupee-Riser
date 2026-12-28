import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server:{watch:{ignored:["**/android/**","**/evidence/**"]}},
  plugins: [
    {name:"dev-refresh",apply:"serve",transformIndexHtml(html){return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,"")}},
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.png', 'favicon.svg'],
      manifest: {
        name: 'Rupee Raiser',
        short_name: 'Rupee Raiser',
        description: 'Smart personal finance, savings goals, habit streaks and rewards.',
        theme_color: '#276e60',
        background_color: '#FFF8E8',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'logo.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ],
        shortcuts: [
          {
            name: 'Record Expense',
            short_name: '+ Expense',
            description: 'Quickly record an expense',
            url: '/#add-expense',
            icons: [{ src: 'logo.png', sizes: '512x512' }]
          },
          {
            name: 'Daily Streak & Widget',
            short_name: 'Streaks',
            description: 'View Pip and your engagement streak',
            url: '/#streaks',
            icons: [{ src: 'logo.png', sizes: '512x512' }]
          },
          {
            name: 'Voice Assistant',
            short_name: 'Voice Log',
            description: 'Speak to record an expense',
            url: '/#voice',
            icons: [{ src: 'logo.png', sizes: '512x512' }]
          },
          {
            name: 'Calendar Activity',
            short_name: 'Calendar',
            description: 'View daily transactions calendar',
            url: '/#calendar',
            icons: [{ src: 'logo.png', sizes: '512x512' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,webp,woff2}'],
        globIgnores: ['**/transformers-*.js'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /\/assets\/transformers-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ai-runtime',
              expiration: { maxEntries: 1, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          },
          {
            urlPattern: /\.(?:png|jpe?g|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'app-images',
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          }
        ]
      },
      devOptions: { enabled: false }
    })
  ],
  build: {
    target: 'es2020',
    sourcemap: false
  }
})
