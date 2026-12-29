import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteStaticCopy } from "vite-plugin-static-copy";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // PDF 미리보기(src/pdf.js)가 실행 중에 불러오는 글꼴과 디코더
    viteStaticCopy({
      targets: ['cmaps', 'standard_fonts', 'wasm'].map((dir) => ({
        src: `node_modules/pdfjs-dist/${dir}/*`,
        dest: 'pdfjs',
        rename: { stripBase: 2 },
      })),
    }),
  ],
  // 개발 중 /api 요청은 `npm run api`로 띄운 Pages Functions로 보낸다.
  server: { proxy: { '/api': 'http://127.0.0.1:8788' } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
