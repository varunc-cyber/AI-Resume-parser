import React from 'react';

export default function HowItWorks() {
  const steps = [
    {
      num: '01',
      title: 'Select Role & Drop PDF',
      desc: 'Choose a role or paste a job description, then upload a PDF or select a sample.'
    },
    {
      num: '02',
      title: 'Extract the facts',
      desc: 'AI extracts skills, qualifications and responsibilities. The server checks excerpts against the source text.'
    },
    {
      num: '03',
      title: 'Compare the evidence',
      desc: 'The scoring rules weigh job requirements and give more credit for demonstrated work.'
    },
    {
      num: '04',
      title: 'Review the gaps',
      desc: 'Open a requirement to see the source wording and improve your resume with accurate examples.'
    }
  ];

  return (
    <section id="how-it-works" className="how-section">
      <div className="container">
        <div className="section-head">
          <span className="badge-pill badge-primary" style={{ marginBottom: '1rem' }}>
            Zero Friction Workflow
          </span>
          <h2 className="section-title">
            How <span className="gradient-text">AI Resume Parser</span> Works
          </h2>
          <p className="section-desc">
            Four simple steps from unoptimized draft to ATS-ready resume.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step, idx) => (
            <div key={idx} className="step-card">
              <div className="step-number">{step.num}</div>
              <h3 className="step-title">{step.title}</h3>
              <p className="step-desc">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
