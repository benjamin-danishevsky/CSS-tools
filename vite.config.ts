import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
  // React Compiler memoizes components and hooks at build time, so the code
  // needs no hand-written useMemo/useCallback for performance.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
})
