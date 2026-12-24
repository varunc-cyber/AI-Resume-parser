import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      q: 'How does the AI Resume Parser calculate my ATS score out of 100?',
      a: 'The server adds up points for skills, applied work, experience, duties and qualifications. Only applicable categories count. The result is an estimate of compatibility.'
    },
    {
      q: 'Is my resume data sent to an external server or saved in a database?',
      a: 'Yes. The server sends extracted text and job criteria to an AI service. Scans may be sent as full PDFs. When connected, MongoDB saves the text, profiles and results for history.'
    },
    {
      q: 'Why are missing skills so critical for getting interviews?',
      a: 'Missing evidence can make it harder to assess your fit. If a requirement is relevant to your work, show how you applied it.'
    },
    {
      q: 'Can I test the parser without uploading my own PDF?',
      a: 'Yes. Select a sample resume to run it through the same analysis.'
    },
    {
      q: 'What should I do if my score is below 75?',
      a: 'Filter the requirement review by missing or partial evidence. Add accurate examples and check the job priorities.'
    }
  ];

  return (
    <section id="faq" className="faq-section">
      <div className="container">
        <div className="section-head">
          <span className="badge-pill badge-primary" style={{ marginBottom: '1rem' }}>
            Got Questions?
          </span>
          <h2 className="section-title">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
          <p className="section-desc">
            Everything you need to know about ATS scoring and the AI Resume Parser.
          </p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div key={index} className="faq-item">
                <button 
                  className="faq-question"
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                >
                  <span>{faq.q}</span>
                  <ChevronDown 
                    size={18} 
                    style={{ 
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                      flexShrink: 0
                    }} 
                  />
                </button>
                {isOpen && (
                  <div className="faq-answer">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
