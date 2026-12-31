import { supabase } from './supabase';
import { lang, t } from './i18n';

const MAX_PIXELS = 4_000_000;
const MAX_PDF = 5_000_000;

function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(t('파일을 열지 못했어요.')));
    reader.readAsDataURL(blob);
  });
}

// 휴대폰 사진은 크므로 글자가 읽히는 크기로 줄여 보낸다. 긴 캡처를 위해 변이 아닌 면적을 기준으로 한다.
async function shrinkImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(t('이 사진 형식은 열 수 없어요. JPG나 PNG로 올려 주세요.'));
  }
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // 투명한 PNG가 검게 변하지 않게 한다.
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.88);
}

export async function extractItems(file, signal) {
  const isPdf = file.type === 'application/pdf';
  if (isPdf && file.size > MAX_PDF) throw new Error(t('PDF가 너무 커요. 5MB 이하로 올려 주세요.'));
  const dataUrl = await (isPdf ? readDataUrl(file) : shrinkImage(file));

  const session = supabase && (await supabase.auth.getSession()).data.session;
  const login = session ? { Authorization: `Bearer ${session.access_token}` } : {};

  let response;
  try {
    response = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...login },
      body: JSON.stringify({ name: file.name, dataUrl, lang }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(t('서버에 연결하지 못했어요.'), { cause: error });
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body?.items)) {
    throw new Error(t(body?.error ?? '자동 추출 서버가 응답하지 않아요.'));
  }
  return body.items;
}
