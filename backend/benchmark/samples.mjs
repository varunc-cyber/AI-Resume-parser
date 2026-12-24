import { SAMPLE_RESUMES } from '../../frontend/src/data/rolesData.js';
import { ResumeService } from '../service/resumeService.js';
import assert from 'node:assert/strict';
for (const sample of SAMPLE_RESUMES) {
  const start = Date.now();
  const result = await ResumeService.reanalyzeResumeText({
    roleId: sample.roleId,
    resumeText: sample.mockExtractedText,
  });
  const p = result.resumeProfile;
  console.log(
    sample.fileLabel,
    Date.now() - start,
    p.skills.length,
    p.experience.length,
    p.projects.length,
    p.discarded,
    result.score,
  );
  assert.ok(p.skills.length > 2);
  assert.ok(result.scorecard.requirements.length > 0);
}
