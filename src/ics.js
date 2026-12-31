// 휴대전화 기본 달력, 구글 캘린더 등에서 열 수 있는 iCalendar 파일을 만든다.
import { addDays } from './dates';
import { money, t } from './i18n';

const escape = (text) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const compact = (ymd) => ymd.replaceAll('-', '');

// 한 줄은 75바이트를 넘을 수 없어 한글이 잘리지 않게 글자 단위로 나눈다.
function fold(line) {
  const encoder = new TextEncoder();
  let out = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 73) {
      out += '\r\n ';
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

export function toIcs(entries, now = new Date()) {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const events = entries.flatMap((e) => {
    const notes = [
      e.supplies.length && t('준비물: {names}', { names: e.supplies.map((s) => s.name).join(', ') }),
      e.amount !== null && t('금액: {amount}', { amount: money(e.amount) }),
    ].filter(Boolean);
    return [
      'BEGIN:VEVENT',
      `UID:${e.id}@family-notice`,
      `DTSTAMP:${stamp}`,
      // 시간대를 붙이지 않은 시각은 달력이 보는 사람의 현지 시각으로 처리한다.
      ...(e.time
        ? [`DTSTART:${compact(e.due)}T${e.time.replace(':', '')}00`, 'DURATION:PT30M']
        : [`DTSTART;VALUE=DATE:${compact(e.due)}`, `DTEND;VALUE=DATE:${compact(addDays(e.due, 1))}`]),
      `SUMMARY:${escape(e.todo)}`,
      ...(notes.length ? [`DESCRIPTION:${escape(notes.join('\n'))}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escape(e.todo)}`,
      `TRIGGER:${e.time ? '-PT2H' : '-PT15H'}`, // 하루 종일 일정은 전날 오전 9시
      'END:VALARM',
      'END:VEVENT',
    ];
  });
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//family-notice//KO', ...events, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}

export function downloadIcs(entries) {
  const url = URL.createObjectURL(new Blob([toIcs(entries)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = t('가족-알림장.ics');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
