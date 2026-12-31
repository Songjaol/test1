import { SUPABASE_URL } from '../shared/supabase.js';
import { readFileSync } from 'node:fs';
import { site } from './config.js';
import { enPages } from './en.js';
import { notFound, pages } from './pages.js';

const NAV = [['/how-to/', '사용법'], ['/guide/', '생활 가이드'], ['/about/', '소개']];
const FOOT = [['/about/', '소개'], ['/contact/', '문의하기'], ['/privacy/', '개인정보처리방침'], ['/terms/', '이용약관']];
const attr = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

// 통계, 화면 녹화, 광고는 모두 public/consent.js가 나라와 동의 여부를 보고 불러온다.
const consentTag = (page) =>
  `<script src="/consent.js" defer data-ask="1" data-gtm="${site.gtm}" data-clarity="${site.clarity}"${page.ads ? ` data-ads="${site.adsense}"` : ''}></script>`;

// /app 주소의 # 뒤에는 초대 코드나 로그인 토큰이 올 수 있다. 그때는 Google에 전달되지 않도록 태그를 불러오지 않는다.
// 앱이 주소의 초대 코드를 지우기 전에 판단해야 하므로 바로 확인하고, 내려받기만 화면이 뜬 뒤로 미룬다.
// 화면 녹화(Clarity)와 광고는 가족 일정과 문서가 보이는 /app에 절대 넣지 않는다.
const appConsentTag = `if (!location.hash.includes('=')) {
  addEventListener('load', () => setTimeout(() => {
    if (location.hash.includes('=')) return;
    const tag = document.createElement('script');
    tag.src = '/consent.js';
    tag.dataset.gtm = '${site.gtm}';
    document.head.append(tag);
  }, 1000));
}`;

// 글꼴 회사에 방문자의 IP가 가지 않도록 글꼴을 직접 제공한다. 파일은 vite.config.js에서 복사한다.
const fontCss = () =>
  [400, 600, 700]
    .map((weight) => readFileSync(`node_modules/@fontsource/ibm-plex-sans-kr/${weight}.css`, 'utf8'))
    .join('\n');

const TEXT = {
  ko: { name: site.name, home: '/', skip: '본문으로 건너뛰기', menu: '주 메뉴', info: '사이트 정보', open: '내 캘린더 열기', app: '/app', cookies: '쿠키 설정', locale: 'ko_KR', image: '안내문 한 장이 우리 가족 할 일로', nav: NAV, foot: FOOT },
  en: { name: site.nameEn, home: '/en/', skip: 'Skip to content', menu: 'Main menu', info: 'Site information', open: 'Open calendar', app: '/app?lang=en', cookies: 'Cookie settings', locale: 'en_US', image: 'A Korean notice turned into family tasks', nav: [['/en/guide/', 'Guides']], foot: [['/en/#contact', 'Contact'], ['/en/privacy/', 'Privacy Policy'], ['/en/terms/', 'Terms of Service']] },
};

export function renderPage(page) {
  const lang = page.lang ?? 'ko';
  const text = TEXT[lang];
  // 같은 내용의 다른 언어 페이지. 없으면 영어 소개로 보낸다.
  const english = lang === 'en' ? page.path : enPages.find((p) => p.ko === page.path)?.path;
  const korean = page.ko ?? page.path;
  const other = lang === 'en' ? `<a href="${korean}" lang="ko">한국어</a>` : `<a href="${english ?? '/en/'}" lang="en">English</a>`;
  const title = page.title.includes(text.name) ? page.title : `${page.title} | ${text.name}`;
  const url = site.url + page.path;
  const links = (list) =>
    list.map(([href, text]) => `<a href="${href}"${page.path.startsWith(href) ? ' aria-current="page"' : ''}>${text}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${consentTag(page)}
<title>${title}</title>
<meta name="description" content="${attr(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
${english ? `<link rel="alternate" hreflang="ko" href="${site.url}${korean}">
<link rel="alternate" hreflang="en" href="${site.url}${english}">` : ''}
<meta property="og:title" content="${attr(page.title)}">
<meta property="og:description" content="${attr(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${text.locale}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${text.name}">
<meta property="og:image" content="${site.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${text.image}">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="google-adsense-account" content="${site.adsense}">
<meta name="naver-site-verification" content="a59860bdd09f7ce5c5d7d468d37752553004583e">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/fonts/plex.css">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#content">${text.skip}</a>
<header><div class="wrap"><a class="brand" href="${text.home}">${text.name}</a><nav aria-label="${text.menu}">${links(text.nav)}${other}<a class="go" href="${text.app}">${text.open}</a></nav></div></header>
<div id="content">${page.body.replaceAll('<table>', '<div class="scroll"><table>').replaceAll('</table>', '</table></div>')}</div>
<footer><div class="wrap"><nav aria-label="${text.info}">${links(text.foot)}<button type="button" class="link" data-cookie-settings>${text.cookies}</button></nav><p>© ${site.updated.slice(0, 4)} ${site.operator || text.name}</p></div></footer>
</body>
</html>`;
}

function files() {
  const urls = [...pages.map((p) => p.path), '/app'];
  return {
    ...Object.fromEntries(pages.map((p) => [`${p.path.slice(1)}index.html`, renderPage(p)])),
    '404.html': renderPage(notFound),
    'fonts/plex.css': fontCss(),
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
      { tag: 'script', children: appConsentTag, injectTo: 'head-prepend' },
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
        const type = path.endsWith('.xml') ? 'application/xml' : path.endsWith('.txt') ? 'text/plain' : path.endsWith('.css') ? 'text/css' : 'text/html';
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
