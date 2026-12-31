import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { site } from '../site/config.js';
import { notFound, pages } from '../site/pages.js';
import { renderPage, sitePages } from '../site/plugin.js';

const adScript = `data-ads="${site.adsense}"`;

test('사이트 안의 모든 링크가 실제 페이지로 이어진다', () => {
  const known = new Set([...pages.map((p) => p.path), '/app']);
  for (const page of [...pages, notFound]) {
    const body = renderPage(page).split('<body>')[1];
    const links = [...body.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]);
    expect(links.filter((l) => !known.has(l)), page.path).toEqual([]);
  }
});

test('제목과 설명이 겹치지 않고 h1은 하나다', () => {
  for (const key of ['path', 'title', 'description']) {
    expect(new Set(pages.map((p) => p[key])).size).toBe(pages.length);
  }
  for (const page of pages) expect(page.body.match(/<h1>/g), page.path).toHaveLength(1);
});

test('광고 코드는 콘텐츠 페이지에만 있다', () => {
  for (const page of pages) expect(renderPage(page).includes(adScript), page.path).toBe(Boolean(page.ads));
  expect(renderPage(notFound)).not.toContain(adScript);
  expect(readFileSync('app.html', 'utf8')).not.toContain(adScript);
  for (const path of ['/contact/', '/privacy/', '/terms/']) expect(pages.find((p) => p.path === path).ads).toBeFalsy();
});

test('공유 미리보기 이미지가 모든 공개 페이지와 /app에 있고 크기가 맞는다', () => {
  const tag = 'property="og:image" content="https://gajokcal.com/og.png"';
  for (const page of pages) expect(renderPage(page), page.path).toContain(tag);
  expect(readFileSync('app.html', 'utf8')).toContain(tag);
  const png = readFileSync('public/og.png');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('통계, 녹화, 광고 코드는 consent.js로만 불러온다', () => {
  const direct = /googletagmanager|clarity\.ms|googlesyndication|fonts\.g/;
  for (const page of [...pages, notFound]) {
    const [head] = renderPage(page).split('<body>');
    expect(head.match(/src="\/consent\.js"/g), page.path).toHaveLength(1);
    expect(head, page.path).not.toMatch(direct);
  }
  const [{ children }] = sitePages().transformIndexHtml();
  expect(children + readFileSync('app.html', 'utf8')).not.toMatch(direct);
});

test('영어 페이지는 한국어 페이지와 서로 이어진다', () => {
  for (const page of pages.filter((p) => p.lang === 'en')) {
    const korean = pages.find((p) => p.path === page.ko);
    for (const html of [renderPage(page), renderPage(korean)]) {
      expect(html).toContain(`hreflang="ko" href="${site.url}${korean.path}"`);
      expect(html).toContain(`hreflang="en" href="${site.url}${page.path}"`);
    }
    expect(renderPage(page)).toContain('<html lang="en">');
    expect(renderPage(korean)).toContain(`<a href="${page.path}" lang="en">English</a>`);
  }
});

test('/app 주소에 초대 코드나 로그인 토큰이 있으면 Google 태그를 불러오지 않는다', () => {
  const [{ children }] = sitePages().transformIndexHtml();
  // 태그는 화면이 뜬 뒤에 붙으므로 load 이벤트와 타이머를 바로 실행한다. later는 그 사이에 바뀐 주소다.
  const load = (hash, later = hash) => {
    const append = vi.fn();
    const location = { hash };
    const onLoad = vi.fn();
    new Function('location', 'document', 'window', 'dataLayer', 'addEventListener', 'setTimeout', children)(
      location, { createElement: () => ({ dataset: {} }), head: { append } }, {}, [], onLoad, (run) => run()
    );
    expect(append).not.toHaveBeenCalled();
    location.hash = later;
    onLoad.mock.calls.forEach(([, run]) => run());
    return append.mock.calls.length;
  };
  expect(load('')).toBe(1);
  expect(load('#invite=abc', '')).toBe(0);
  expect(load('', '#invite=abc')).toBe(0);
  expect(load('#invite=abc')).toBe(0);
  expect(load('#access_token=abc&type=recovery')).toBe(0);
});

test('화면을 녹화하는 Clarity와 광고는 /app에 넣지 않는다', () => {
  const [{ children }] = sitePages().transformIndexHtml();
  expect(children + readFileSync('app.html', 'utf8')).not.toMatch(/dataset\.(clarity|ads)|data-clarity|data-ads/);
});
