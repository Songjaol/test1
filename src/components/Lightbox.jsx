import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';

const MAX_ZOOM = 8;

function Lightbox({ images, start, name, onClose }) {
  const dialog = useRef(null);
  const stage = useRef(null);
  const image = useRef(null);
  const target = useRef({ x: 0.5, y: 0.5 }); // 확대한 뒤 화면 가운데에 둘 지점(비율)
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState(0); // 화면에 한 장이 다 들어올 때의 너비

  function measure() {
    const { naturalWidth: w, naturalHeight: h } = image.current;
    const { clientWidth, clientHeight } = stage.current;
    if (w && h) setFit(Math.min(clientWidth, (clientHeight * w) / h));
  }

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      element.close();
    };
  }, []);

  useLayoutEffect(() => {
    const box = stage.current;
    box.scrollLeft = target.current.x * image.current.offsetWidth - box.clientWidth / 2;
    box.scrollTop = target.current.y * image.current.offsetHeight - box.clientHeight / 2;
  }, [zoom]);

  function pointAt(clientX, clientY) {
    const r = image.current.getBoundingClientRect();
    target.current = { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
  }

  function step(factor) {
    const r = stage.current.getBoundingClientRect();
    pointAt(r.left + r.width / 2, r.top + r.height / 2);
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(1, z * factor)));
  }

  function toggle(e) {
    // 키보드로 누르면 좌표가 없으므로 가운데를 확대한다.
    if (e.detail === 0) target.current = { x: 0.5, y: 0.5 };
    else pointAt(e.clientX, e.clientY);
    // 세로로 긴 캡처도 한 번에 읽을 수 있는 너비까지 키운다.
    const readable = fit ? Math.min(stage.current.clientWidth, 1000) / fit : 2;
    setZoom(zoom > 1 ? 1 : Math.min(MAX_ZOOM, Math.max(2, readable)));
  }

  function turn(n) {
    target.current = { x: 0.5, y: 0.5 };
    setZoom(1);
    setIndex(index + n);
  }

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={t('{name} 크게 보기', { name })}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="lightbox-bar">
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => turn(-1)} disabled={index === 0}>{t('이전')}</button>
            <span>{index + 1} / {images.length}</span>
            <button type="button" onClick={() => turn(1)} disabled={index === images.length - 1}>{t('다음')}</button>
          </>
        )}
        <button type="button" onClick={() => step(1 / 1.5)} disabled={zoom <= 1} aria-label={t('축소')}>−</button>
        <span aria-live="polite">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => step(1.5)} disabled={zoom >= MAX_ZOOM} aria-label={t('확대')}>+</button>
        <button type="button" className="close" onClick={onClose}>{t('닫기')}</button>
      </div>
      <div ref={stage} className="stage">
        <button
          type="button"
          className={zoom > 1 ? 'zoomed' : ''}
          aria-label={zoom > 1 ? t('원래 크기로') : t('눌러서 확대')}
          onClick={toggle}
        >
          <img
            ref={image}
            src={images[index]}
            alt={t('{name} {n}쪽', { name, n: index + 1 })}
            style={fit ? { width: fit * zoom } : undefined}
            onLoad={measure}
          />
        </button>
      </div>
    </dialog>
  );
}

export default Lightbox;
