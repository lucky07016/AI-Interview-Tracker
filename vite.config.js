import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    server: {
      proxy: {
        // Proxies /api/linkedin/token → LinkedIn's token endpoint.
        // This runs server-side so the client_secret is never exposed in the browser.
        '/api/linkedin/token': {
          target: 'https://www.linkedin.com',
          changeOrigin: true,
          rewrite: () => '/oauth/v2/accessToken',
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq, req) => {
              // Parse the incoming body and inject client_secret before forwarding
              let body = ''
              req.on('data', (chunk) => { body += chunk })
              req.on('end', () => {
                const params = new URLSearchParams(body)
                params.set('client_secret', env.VITE_LINKEDIN_CLIENT_SECRET)
                const finalBody = params.toString()
                proxyReq.setHeader('Content-Type', 'application/x-www-form-urlencoded')
                proxyReq.setHeader('Content-Length', Buffer.byteLength(finalBody))
                proxyReq.write(finalBody)
                proxyReq.end()
              })
            })
          },
        },
      },
    },
  }
})

