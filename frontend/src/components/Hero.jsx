import React from 'react';
import { Upload, Sparkles, CheckCircle2, Zap, Shield, Target } from 'lucide-react';

export default function Hero({ onUploadClick, onLoadSample }) {
  return (
    <section className="hero-section">
      <div className="container">
        <h1 className="hero-title">
          <span className="gradient-text">AI RESUME PARSER</span>
        </h1>

        <p className="hero-subtitle">
          Upload your PDF resume below to compare it with a job description, inspect the evidence and see where you lost points.
        </p>

        <div className="hero-cta-group">
          <button className="btn-primary" onClick={onUploadClick} style={{ padding: '0.9rem 2.2rem', fontSize: '1.05rem' }}>
            <Upload size={18} />
            <span>Upload PDF Resume</span>
          </button>

          <button className="btn-secondary" onClick={() => onLoadSample('alex-fullstack')} style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}>
            <Sparkles size={18} color="#818cf8" />
            <span>Try Sample Resume</span>
          </button>
        </div>

        <div className="hero-stats-row">
          <div className="stat-item">
            <span className="stat-num gradient-text">6</span>
            <span className="stat-label">Scoring categories</span>
          </div>
          <div className="stat-item">
            <span className="stat-num">4</span>
            <span className="stat-label">Evidence levels</span>
          </div>
          <div className="stat-item">
            <span className="stat-num" style={{ color: '#10b981' }}>5</span>
            <span className="stat-label">Role presets</span>
          </div>
          <div className="stat-item">
            <span className="stat-num">100</span>
            <span className="stat-label">Possible points</span>
          </div>
        </div>
      </div>
    </section>
  );
}
