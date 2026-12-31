import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import en from '../src/en';

const files = readdirSync('src', { recursive: true })
  .filter((f) => /\.jsx?$/.test(f) && !/test\.jsx$|^en\.js$|^setupTests\.js$/.test(f))
  .map((f) => [f, readFileSync(`src/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '')]);
const server = readFileSync('functions/api/extract.js', 'utf8');
const used = [
  ...files.flatMap(([, code]) => [...code.matchAll(/\btx?\((?:body\?\.error \?\? )?'([^']+)'/g)].map((m) => m[1])),
  ...[...server.matchAll(/fail\(\d+, '([^']+)'/g)].map((m) => m[1]),
];

test('화면과 서버 오류에 쓰인 모든 문장에 영어가 있고, 쓰지 않는 번역은 없다', () => {
  expect(used.length).toBeGreaterThan(200);
  expect(used.filter((key) => !(key in en))).toEqual([]);
  expect(Object.keys(en).filter((key) => !used.includes(key))).toEqual([]);
});

test('영어 문장에 한국어 문장과 같은 값이 들어간다', () => {
  const slots = (text) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
  for (const [key, value] of Object.entries(en)) {
    for (const n of [1, 2]) expect(slots(typeof value === 'function' ? value({ n }) : value), key).toEqual(slots(key));
  }
});

test('t()를 거치지 않은 한국어 문장이 화면 코드에 없다', () => {
  // 언어별로 따로 만드는 날짜와 금액, 한국어로 두는 예시 문서, 언어 이름
  const allowed = ['dates.js', 'i18n.js', 'sampleData.js', 'components/LanguageSwitch.jsx'];
  for (const [file, code] of files) {
    if (allowed.includes(file)) continue;
    const rest = code.replace(/\btx?\((?:body\?\.error \?\? )?'[^']+'/g, '');
    expect(rest.split('\n').filter((line) => /[가-힣]/.test(line)), file).toEqual([]);
  }
});
