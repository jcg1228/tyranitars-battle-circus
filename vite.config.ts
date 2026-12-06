import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  // Accept our own VITE_ names (.env.local) or the names Vercel's Supabase integration creates.
  // Only the public URL and anon key are exposed to the browser, never service-role or secret keys.
  const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || ''
  const supabaseAnonKey =
    env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey),
      // Vercel sets VERCEL_GIT_COMMIT_SHA at build time; shown on the health page.
      'import.meta.env.VITE_COMMIT_SHA': JSON.stringify(env.VERCEL_GIT_COMMIT_SHA ?? ''),
    },
  }
})
