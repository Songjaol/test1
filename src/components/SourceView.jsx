import UploadedSource from './UploadedSource';

function SourceView({ source, active }) {
  if (!source) return <p className="empty">직접 넣은 항목이라 원본이 없어요.</p>;

  if (source.url) return <UploadedSource key={source.url} source={source} />;

  return (
    <div className={`document ${active ? 'focusing' : ''}`}>
      <span className="doc-kind">{source.kind}</span>
      <h3>{source.name}</h3>
      {source.lines.map((line, i) => (
        <p key={i}>
          {line.map((part, j) =>
            typeof part === 'string' ? (
              part
            ) : (
              <mark key={j} className={`${part.field} ${active === `${part.item}-${part.field}` ? 'active' : ''}`}>
                {part.text}
              </mark>
            )
          )}
        </p>
      ))}
    </div>
  );
}

export default SourceView;
