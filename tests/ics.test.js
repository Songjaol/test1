import { expect, test } from 'vitest';
import { toIcs } from '../src/ics';

const base = { id: 'a', todo: '우유값, 납부; 확인', due: '2026-12-31', time: '', supplies: [], amount: null };
const now = new Date('2026-12-30T01:02:03Z');

test('하루 종일 일정은 다음 날 끝나고 특수문자를 바꿔 쓴다', () => {
  const ics = toIcs([base], now);
  expect(ics).toContain('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101');
  expect(ics).toContain('SUMMARY:우유값\\, 납부\\; 확인');
  expect(ics).toContain('DTSTAMP:20261230T010203Z');
});

test('시각, 준비물, 금액을 넣고 긴 줄을 75바이트 안에서 나눈다', () => {
  const ics = toIcs([{ ...base, time: '09:30', amount: 45000, supplies: [{ name: '실내화' }, { name: '가'.repeat(60) }] }], now);
  expect(ics).toContain('DTSTART:20261231T093000');
  for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(ics.replaceAll('\r\n ', '')).toContain(`준비물: 실내화\\, ${'가'.repeat(60)}\\n금액: 45\\,000원`);
});
