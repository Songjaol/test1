// PDF를 페이지별 이미지로 바꾼다. pdf.js는 크므로 PDF를 볼 때만 불러온다.
const PAGE_WIDTH = 1600;
export const MAX_PAGES = 20;

let latest = null; // 같은 문서를 다시 그리지 않도록 마지막 결과만 기억한다.

let failures = 0;

// 해시가 붙은 파일은 새로 배포하면 사라져서 열려 있던 탭이 못 찾는다. 그래서 이름이 바뀌지 않는 주소를 쓴다.
// 브라우저가 불러오기 실패를 기억할 수 있어, 실패한 뒤에는 주소를 바꿔 다시 요청한다.
function loadPdfjs() {
  const url = `/pdfjs/build/pdf.min.mjs${failures ? `?retry=${failures}` : ''}`;
  return import(/* @vite-ignore */ url).catch((error) => {
    failures += 1;
    throw error;
  });
}

async function render(url) {
  const pdfjs = await loadPdfjs();
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/build/pdf.worker.min.mjs';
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
  if (latest?.url !== url) {
    const entry = { url, result: render(url) };
    latest = entry;
    // 실패는 기억하지 않아야 다시 열 수 있다.
    entry.result.catch(() => {
      if (latest === entry) latest = null;
    });
  }
  return latest.result;
}
