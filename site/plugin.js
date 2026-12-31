import { SUPABASE_URL } from '../shared/supabase.js';
import { site } from './config.js';
import { notFound, pages } from './pages.js';

const NAV = [['/how-to/', '사용법'], ['/guide/', '생활 가이드'], ['/about/', '소개']];
const FOOT = [['/about/', '소개'], ['/contact/', '문의하기'], ['/privacy/', '개인정보처리방침'], ['/terms/', '이용약관']];
const attr = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

const GTM_URL = `https://www.googletagmanager.com/gtm.js?id=${site.gtm}`;
const GTAG = `window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());`;
const googleTag = `<script async src="${GTM_URL}"></script>
<script>
  ${GTAG}
</script>`;
// 화면 녹화와 히트맵. 가족 일정과 문서가 보이는 /app에는 절대 넣지 않는다.
const clarityTag = `<script>
  (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window, document, "clarity", "script", "${site.clarity}");
</script>`;
// /app 주소의 # 뒤에는 초대 코드나 로그인 토큰이 올 수 있다. 그때는 Google에 전달되지 않도록 태그를 불러오지 않는다.
// 앱이 주소의 초대 코드를 지우기 전에 판단해야 하므로 바로 확인하고, 내려받기만 화면이 뜬 뒤로 미룬다.
const appGoogleTag = `if (!location.hash.includes('=')) {
  ${GTAG}
  addEventListener('load', () => setTimeout(() => {
    if (location.hash.includes('=')) return;
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = '${GTM_URL}';
    document.head.append(tag);
  }, 1000));
}`;

export function renderPage(page) {
  const title = page.title.includes(site.name) ? page.title : `${page.title} | ${site.name}`;
  const url = site.url + page.path;
  const links = (list) =>
    list.map(([href, text]) => `<a href="${href}"${page.path.startsWith(href) ? ' aria-current="page"' : ''}>${text}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="ko">
<head>
${googleTag}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${clarityTag}
<title>${title}</title>
<meta name="description" content="${attr(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:title" content="${attr(page.title)}">
<meta property="og:description" content="${attr(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="ko_KR">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:image" content="${site.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="안내문 한 장이 우리 가족 할 일로">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="google-adsense-account" content="${site.adsense}">
<meta name="naver-site-verification" content="a59860bdd09f7ce5c5d7d468d37752553004583e">
${page.ads ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsense}" crossorigin="anonymous"></script>` : ''}
<link rel="icon" href="/favicon.ico">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;600;700&display=swap">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#content">본문으로 건너뛰기</a>
<header><div class="wrap"><a class="brand" href="/">${site.name}</a><nav aria-label="주 메뉴">${links(NAV)}<a href="/app?lang=en" lang="en">English</a><a class="go" href="/app">내 캘린더 열기</a></nav></div></header>
<div id="content">${page.body.replaceAll('<table>', '<div class="scroll"><table>').replaceAll('</table>', '</table></div>')}</div>
<footer><div class="wrap"><nav aria-label="사이트 정보">${links(FOOT)}</nav><p>© ${site.updated.slice(0, 4)} ${site.operator || site.name}</p></div></footer>
</body>
</html>`;
}

function files() {
  const urls = [...pages.map((p) => p.path), '/app'];
  return {
    ...Object.fromEntries(pages.map((p) => [`${p.path.slice(1)}index.html`, renderPage(p)])),
    '404.html': renderPage(notFound),
    'robots.txt': `User-agent: *\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `<url><loc>${site.url}${u}</loc><lastmod>${site.updated}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`,
  };
}

// 소개와 가이드는 JavaScript 없이 읽히는 HTML로 만들고, 도구만 React 앱(app.html)으로 둔다.
export function sitePages() {
  return {
    name: 'site-pages',
    config: () => ({ appType: 'mpa', build: { rollupOptions: { input: 'app.html' } } }),
    transformIndexHtml: () => [
      { tag: 'script', children: appGoogleTag, injectTo: 'head-prepend' },
      // 로그인한 사람의 일정을 빨리 받도록 저장 서버에 미리 연결한다.
      ...(SUPABASE_URL ? [{ tag: 'link', attrs: { rel: 'preconnect', href: SUPABASE_URL, crossorigin: true }, injectTo: 'head' }] : []),
    ],
    configureServer(server) {
      const map = files();
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0];
        if (path === '/app') {
          req.url = '/app.html';
          return next();
        }
        const body = map[path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1)];
        if (!body) return next();
        const type = path.endsWith('.xml') ? 'application/xml' : path.endsWith('.txt') ? 'text/plain' : 'text/html';
        res.setHeader('Content-Type', `${type}; charset=utf-8`);
        return res.end(body);
      });
    },
    generateBundle() {
      if (!site.email) this.warn('site/config.js에 문의 이메일이 없습니다. 배포하기 전에 채워 주세요.');
      for (const [fileName, source] of Object.entries(files())) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
