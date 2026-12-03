import { useState } from 'react';

export function ExperimentalDemosSection() {
  const [hudPreviewText, setHudPreviewText] = useState('HELLO • HEURISTIC DEMO');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="notice-box notice-warning" role="note">
        <strong>Simulated UI Concepts Only:</strong> None of the modules on this page provide
        real biometric authentication, live external video calls, connected smart-glasses
        hardware, or production enterprise APIs.
      </div>

      <div className="grid-2">
        <article className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              Face + Sign Concept
            </h2>
            <span className="badge badge-amber">Simulated UI Mockup</span>
          </div>
          <p className="muted" style={{ marginTop: 8, fontSize: '0.9rem' }}>
            Visual concept showing how multi-factor gesture prompts could appear in an accessible
            sign-in flow. This demo does <strong>not</strong> perform real biometric verification
            and does <strong>not</strong> secure any account or route.
          </p>
          <div className="notice-box">
            Sample Prompt: &ldquo;Hold static pose L&rdquo; &rarr; <em>Mock verification disabled</em>
          </div>
        </article>

        <article className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              Smart Glasses HUD Mockup
            </h2>
            <span className="badge badge-amber">No Hardware Connected</span>
          </div>
          <p className="muted" style={{ marginTop: 8, fontSize: '0.9rem' }}>
            Preview of an assistive caption overlay layout for wearable displays. No Bluetooth or
            glasses SDK is connected.
          </p>

          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              background: '#050912',
              border: '1px solid var(--border-strong)',
              color: '#2dd4bf',
              fontFamily: 'monospace',
            }}
          >
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>MOCK HUD OVERLAY (SIMULATED)</div>
            <div style={{ fontSize: '1.15rem', marginTop: 6 }}>{hudPreviewText}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setHudPreviewText('HELLO • STATIC POSE SAMPLE')}
            >
              Sample: HELLO
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setHudPreviewText('I LOVE YOU • STATIC POSE SAMPLE')}
            >
              Sample: I LOVE YOU
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
