// PDF를 페이지별 이미지로 바꾼다. pdf.js는 크므로 PDF를 볼 때만 불러온다.
const PAGE_WIDTH = 1600;
export const MAX_PAGES = 20;

let latest = null; // 같은 문서를 다시 그리지 않도록 마지막 결과만 기억한다.

async function render(url) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  // 한글 글꼴이 포함되지 않은 PDF와 스캔 문서에 필요한 파일. vite.config.js에서 복사한다.
  const task = pdfjs.getDocument({
    url,
    cMapUrl: '/pdfjs/cmaps/',
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    wasmUrl: '/pdfjs/wasm/',
  });
  try {
    const doc = await task.promise;
    const images = [];
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PAGES); n += 1) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: PAGE_WIDTH / page.getViewport({ scale: 1 }).width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      images.push(canvas.toDataURL('image/jpeg', 0.9));
    }
    return { images, total: doc.numPages };
  } finally {
    await task.destroy();
  }
}

export function renderPdf(url) {
  if (latest?.url !== url) latest = { url, result: render(url) };
  return latest.result;
}
