import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { notFound, pages } from '../site/pages.js';
import { renderPage } from '../site/plugin.js';

const adScript = 'adsbygoogle.js';

test('사이트 안의 모든 링크가 실제 페이지로 이어진다', () => {
  const known = new Set([...pages.map((p) => p.path), '/app']);
  for (const page of [...pages, notFound]) {
    const body = renderPage(page).split('<body>')[1];
    const links = [...body.matchAll(/href="(\/[^"#]*)/g)].map((m) => m[1]);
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
