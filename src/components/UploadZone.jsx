import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';

const isSupported = (file) => file.type.startsWith('image/') || file.type === 'application/pdf';

function UploadZone({ samples, onFile, onSample }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  function take(file) {
    if (!file) return;
    if (!isSupported(file)) {
      setError(t('사진이나 PDF 파일만 올릴 수 있어요.'));
      return;
    }
    onFile(file);
  }

  // 캡처한 이미지를 바로 붙여넣을 수 있게 한다.
  useEffect(() => {
    function onPaste(e) {
      const file = [...(e.clipboardData?.files ?? [])].find(isSupported);
      if (file) onFile(file);
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [onFile]);

  return (
    <section
      className={`wrap upload ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        take(e.dataTransfer.files[0]);
      }}
    >
      <div className="upload-grid">
        <div>
          <h1>{t('안내문, 고지서, 문자 캡처를 올려 주세요')}</h1>
          <p>{t('할 일, 마감일, 준비물, 금액을 정리해 캘린더에 넣어요.')}</p>
          <button className="primary big" onClick={() => input.current.click()}>
            {t('사진 또는 PDF 고르기')}
          </button>
          <input
            ref={input}
            type="file"
            hidden
            accept="image/*,application/pdf"
            aria-label={t('파일 올리기')}
            onChange={(e) => {
              take(e.target.files[0]);
              e.target.value = '';
            }}
          />
          <p className="hint">{t('파일을 끌어다 놓거나 캡처를 붙여넣어도 돼요. 올린 파일은 내용을 읽기 위해 OpenAI로 전송돼요.')}</p>
          {error && <p role="alert" className="error">{error}</p>}
        </div>
        <div className="samples">
          <p>{t('예시로 먼저 보기')}</p>
          <div className="papers">
            {samples.map((s) => (
              <button key={s.id} className="paper" onClick={() => onSample(s)}>
                <span>{s.kind}</span>
                <strong>{s.name}</strong>
                <i className="ln" />
                {['due', 'amount', 'supplies']
                  .filter((field) => s.lines.flat().some((part) => part.field === field))
                  .map((field) => <i key={field} className={`ln ${field}`} />)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default UploadZone;
