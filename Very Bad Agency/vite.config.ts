import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { seoPlugin } from './build/seo'
import { contentPagesPlugin } from './build/content-pages'
import { analyticsPlugin } from './build/analytics'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    {
      name: 'isolate-admin-style-sources',
      enforce: 'pre',
      transform(code, id) {
        // The public Tailwind glob scans the whole project. New CMS source must
        // not add utilities to the existing public stylesheet.
        if (id.replace(/\\/g, '/').endsWith('/src/styles/index.css')) {
          return `${code}\n@source not '../../admin';\n@source not '../../supabase';\n@source not '../../content-pages';\n@source not '../../netlify';\n@source not '../../server';\n`;
        }
      },
    },
    contentPagesPlugin(),
    analyticsPlugin(),
    seoPlugin(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    // Increase the warning threshold for the WebP canvas animation bundle
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: { main: path.resolve(__dirname, 'index.html'), admin: path.resolve(__dirname, 'admin/index.html') },
      output: {
        // Split large vendor dependencies into separate cached chunks
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router'],
          'vendor-motion': ['motion'],
          'vendor-ui': [
            '@radix-ui/react-accordion',
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-tabs',
            '@radix-ui/react-tooltip',
          ],
        },
      },
    },
  },
})
