import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { sitePages } from "./site/plugin.js";
import { viteStaticCopy } from "vite-plugin-static-copy";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    sitePages(),
    // PDF 미리보기(src/pdf.js)가 실행 중에 불러오는 pdf.js 본체, 글꼴, 디코더
    viteStaticCopy({
      targets: [
        {
          src: 'node_modules/@fontsource/ibm-plex-sans-kr/files/*-{400,600,700}-normal*.woff2',
          dest: 'fonts/files',
          rename: { stripBase: true },
        },
        { src: 'node_modules/@fontsource/ibm-plex-sans-kr/LICENSE', dest: 'fonts', rename: { stripBase: true } },
        ...['cmaps', 'standard_fonts', 'wasm'].map((dir) => ({
          src: `node_modules/pdfjs-dist/${dir}/*`,
          dest: 'pdfjs',
          rename: { stripBase: 2 },
        })),
        {
          src: 'node_modules/pdfjs-dist/legacy/build/{pdf,pdf.worker}.min.mjs',
          dest: 'pdfjs',
          rename: { stripBase: 3 },
        },
      ],
    }),
  ],
  // 개발 중 /api 요청은 `npm run api`로 띄운 Pages Functions로 보낸다.
  server: { proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT ?? 8788}` } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
