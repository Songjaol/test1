import { useEffect, useState } from 'react';
import { renderPdf } from '../pdf';
import Lightbox from './Lightbox';

const REASONS = {
  PasswordException: '비밀번호가 걸린 PDF라 열 수 없어요. 비밀번호를 푼 파일이나 화면 캡처를 올려 주세요.',
  InvalidPDFException: '파일이 손상되어 열 수 없어요.',
};

function UploadedSource({ source }) {
  const [pages, setPages] = useState(() => (source.isImage ? { images: [source.url], total: 1 } : null));
  const [failed, setFailed] = useState(null); // 실패한 오류
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(null); // 크게 보고 있는 쪽

  useEffect(() => {
    if (source.isImage) return undefined;
    let ignore = false;
    renderPdf(source.url).then(
      (result) => !ignore && setPages(result),
      (error) => !ignore && setFailed(error)
    );
    return () => {
      ignore = true;
    };
  }, [source, attempt]);

  const link = (
    <a className="source-file" href={source.url} target="_blank" rel="noreferrer">
      {source.name} 새 창에서 열기
    </a>
  );

  if (failed) {
    const reason = REASONS[failed.name];
    return (
      <div role="alert">
        <p>{reason ?? 'PDF 미리보기를 만들지 못했어요.'}</p>
        {!reason && (
          <button
            type="button"
            onClick={() => {
              setFailed(null);
              setAttempt(attempt + 1);
            }}
          >
            미리보기 다시 열기
          </button>
        )}
        <p>{link}</p>
      </div>
    );
  }
  if (!pages) return <p role="status">PDF를 여는 중이에요.</p>;

  return (
    <>
      <p className="zoom-hint">누르면 크게 볼 수 있어요.</p>
      <div className="pages">
        {pages.images.map((src, i) => (
          <button
            key={i}
            type="button"
            aria-label={pages.images.length > 1 ? `${i + 1}쪽 크게 보기` : '원본 크게 보기'}
            onClick={() => setOpen(i)}
          >
            <img className="source-img" src={src} alt="" />
          </button>
        ))}
      </div>
      {pages.total > pages.images.length && (
        <p>전체 {pages.total}쪽 중 {pages.images.length}쪽까지만 보여요. {link}</p>
      )}
      {open !== null && (
        <Lightbox images={pages.images} start={open} name={source.name} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

export default UploadedSource;
