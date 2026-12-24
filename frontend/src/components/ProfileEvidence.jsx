import React from 'react';
import './ProfileEvidence.css';

const labels = {
  skills: 'Skills', mandatorySkills: 'Required skills', preferredSkills: 'Preferred skills',
  otherSkills: 'Skills without a stated priority', experience: 'Experience',
  projects: 'Projects', education: 'Education', achievements: 'Achievements',
  certifications: 'Certifications', responsibilities: 'Responsibilities', domain: 'Domain'
};

function EvidenceList({ profile, heading }) {
  const groups = Object.entries(labels).filter(([key]) => profile[key]?.length);
  const contacts = Object.values(profile.contact || {}).filter(Boolean);
  return (
    <details className="source-profile">
      <summary>{heading}</summary>
      {contacts.length > 0 && <p>{contacts.join(' · ')}</p>}
      {profile.title && <p>{profile.title}</p>}
      {profile.seniority && <p>Seniority · {profile.seniority}</p>}
      {profile.discarded > 0 && (
        <p>Some details were omitted because their wording could not be verified.</p>
      )}
      {groups.map(([key, label]) => (
        <section key={key}>
          <h4>{label}</h4>
          {profile[key].map(({ name, evidence, evidenceType }, i) => (
            <div className="source-line" key={i}>
              <strong>{name}{evidenceType && <small>{evidenceType}</small>}</strong>
              {profile.preset ? <span>{evidence}</span> : <blockquote>{evidence}</blockquote>}
            </div>
          ))}
        </section>
      ))}
    </details>
  );
}

export default function ProfileEvidence({ analysis }) {
  const { resumeProfile, jdProfile } = analysis;
  if (!resumeProfile || !jdProfile) return null;
  return (
    <div className="profile-evidence">
      <EvidenceList profile={resumeProfile} heading="Resume evidence" />
      <EvidenceList profile={jdProfile} heading={jdProfile.preset ? 'Role benchmark' : 'Job requirements'} />
    </div>
  );
}
