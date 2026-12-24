import React from 'react';
import { 
  Zap, ShieldCheck, Target, CheckSquare, Search, Award 
} from 'lucide-react';

export default function Features() {
  const features = [
    {
      icon: <Zap size={24} />,
      title: 'Repeatable scoring',
      desc: 'The same verified facts and evidence links receive the same score for a given month.'
    },
    {
      icon: <ShieldCheck size={24} />,
      title: 'Browser-specific history',
      desc: 'A browser cookie lets you revisit comparisons saved by the server. Clearing the cookie removes your access to that history.'
    },
    {
      icon: <Target size={24} />,
      title: 'Target Role Benchmark',
      desc: 'Compare your resume against concrete industry requirements for Full Stack, Frontend, Backend, AI/ML, and DevOps positions.'
    },
    {
      icon: <CheckSquare size={24} />,
      title: 'Evidence levels',
      desc: 'Filter requirements by strong, matched, partial or missing evidence.'
    },
    {
      icon: <Search size={24} />,
      title: 'Prioritized suggestions',
      desc: 'Start with the largest gaps and describe relevant work you actually performed.'
    },
    {
      icon: <Award size={24} />,
      title: 'Score breakdown',
      desc: 'Check how many points each category earned and why points were deducted.'
    }
  ];

  return (
    <section id="features" className="features-section">
      <div className="container">
        <div className="section-head">
          <span className="badge-pill badge-primary" style={{ marginBottom: '1rem' }}>
            Built for Job Seekers & Developers
          </span>
          <h2 className="section-title">
            Everything You Need to <span className="gradient-text">Ship Winning Resumes</span>
          </h2>
          <p className="section-desc">
            Engineered to remove the guesswork from resume optimization with surgical precision.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feat, idx) => (
            <div key={idx} className="feature-card">
              <div className="feature-icon-box">
                {feat.icon}
              </div>
              <h3 className="feature-card-title">{feat.title}</h3>
              <p className="feature-card-desc">{feat.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
