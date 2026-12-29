import { useEffect, useState } from 'react';
import { renderPdf } from '../pdf';
import Lightbox from './Lightbox';

function UploadedSource({ source }) {
  const [pages, setPages] = useState(() => (source.isImage ? { images: [source.url], total: 1 } : null));
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null); // 크게 보고 있는 쪽

  useEffect(() => {
    if (source.isImage) return undefined;
    let ignore = false;
    renderPdf(source.url).then(
      (result) => !ignore && setPages(result),
      () => !ignore && setFailed(true)
    );
    return () => {
      ignore = true;
    };
  }, [source]);

  const link = (
    <a className="source-file" href={source.url} target="_blank" rel="noreferrer">
      {source.name} 새 창에서 열기
    </a>
  );

  if (failed) return <><p>PDF 미리보기를 만들지 못했어요.</p>{link}</>;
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
