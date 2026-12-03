import { useMemo, useState } from 'react';
import { ASL_ALPHABET, ASL_COMMON_WORDS } from '../../utils/signCatalog';

export function SignReferenceSection({ onPracticeSign }) {
  const [activeTab, setActiveTab] = useState('alphabet'); // 'alphabet' | 'words'
  const [onlySupported, setOnlySupported] = useState(false);

  const items = useMemo(() => {
    const base = activeTab === 'alphabet' ? ASL_ALPHABET : ASL_COMMON_WORDS;
    return onlySupported ? base.filter((item) => item.classifierSupported) : base;
  }, [activeTab, onlySupported]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="tabs-row" role="tablist" aria-label="Sign reference categories">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'alphabet'}
              className="tab-btn"
              onClick={() => setActiveTab('alphabet')}
            >
              ASL Alphabet (A–Z)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'words'}
              className="tab-btn"
              onClick={() => setActiveTab('words')}
            >
              Common Words ({ASL_COMMON_WORDS.length})
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={onlySupported}
            onClick={() => setOnlySupported((prev) => !prev)}
          >
            {onlySupported ? 'Showing: Classifier-Supported Only' : 'Filter: Show Supported Only'}
          </button>
        </div>

        <p className="muted" style={{ margin: '12px 0 0', fontSize: '0.9rem' }}>
          Items tagged <strong>Static Classifier Supported</strong> have explicit single-frame
          landmark rules. Letters like <strong>J</strong> and <strong>Z</strong> require motion
          and are marked reference-only.
        </p>
      </section>

      <div className="sign-grid">
        {items.map((sign) => (
          <article key={sign.id} className="sign-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: '1.25rem', color: 'var(--accent-teal)' }}>{sign.name}</strong>
              <span className={`badge ${sign.classifierSupported ? 'badge-teal' : ''}`}>
                {sign.classifierSupported ? 'Static Classifier Supported' : 'Reference Only'}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.9rem' }}>{sign.description}</p>

            <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
              {sign.limitationNote}
            </p>

            {sign.classifierSupported && onPracticeSign && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 'auto' }}
                onClick={() => onPracticeSign(sign.classifierTarget)}
              >
                Practice {sign.name}
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
