/**
 * Frontend API Service for AI Resume Parser Express & MongoDB Backend
 */

function requestApi(url, options) {
  return fetch(url, { ...options, credentials: 'include' });
}

const rawBase = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE_URL = rawBase.endsWith('/api') ? rawBase : (rawBase === '' ? '/api' : `${rawBase}/api`);

/**
 * Check backend service and MongoDB connection health
 * @returns {Promise<{ status: string, mongoConnected: boolean }>}
 */
export async function checkBackendHealth() {
  try {
    const res = await requestApi(`${API_BASE_URL}/health`);
    if (!res.ok) {
      throw new Error(`Health check returned status ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    return {
      status: 'DOWN',
      mongoConnected: false,
      error: err.message
    };
  }
}

/**
 * Upload resume PDF and optional Job Description for ATS comparison
 * @param {Object} params
 * @param {File} params.file - PDF resume file
 * @param {string} [params.jobDescription] - Target JD text
 * @param {string} [params.roleId] - Target role benchmark identifier
 * @param {string} [params.jobDescriptionTitle] - Human readable role/JD title
 * @returns {Promise<Object>} Analyzed comparison result object
 */
export async function compareResumeWithBackend({
  file,
  jobDescription = '',
  roleId = 'fullstack',
  jobDescriptionTitle = ''
}) {
  const formData = new FormData();
  formData.append('resume', file);
  if (jobDescription && jobDescription.trim()) {
    formData.append('jobDescription', jobDescription.trim());
  }
  if (roleId) {
    formData.append('roleId', roleId);
  }
  if (jobDescriptionTitle) {
    formData.append('jobDescriptionTitle', jobDescriptionTitle);
  }

  const response = await requestApi(`${API_BASE_URL}/resume/compare`, {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Server responded with HTTP ${response.status}`);
  }

  const result = await response.json();
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to analyze resume via backend.');
  }

  return result.data;
}

/**
 * Re-evaluate extracted resume text against a different preset role or custom JD
 * @param {Object} params
 * @returns {Promise<Object>} Analyzed comparison result object
 */
export async function reanalyzeResumeWithBackend({
  resumeText = '',
  comparisonId = '',
  fileName = 'Resume.pdf',
  fileSize = 'N/A',
  jobDescription = '',
  roleId = 'fullstack',
  jobDescriptionTitle = ''
}) {
  const response = await requestApi(`${API_BASE_URL}/resume/reanalyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      resumeText,
      comparisonId,
      fileName,
      fileSize,
      jobDescription: jobDescription ? jobDescription.trim() : '',
      roleId,
      jobDescriptionTitle
    })
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Server responded with HTTP ${response.status}`);
  }

  const result = await response.json();
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to re-analyze resume via backend.');
  }

  return result.data;
}

/**
 * Retrieve recent saved comparison history from MongoDB
 * @param {number} [limit=20]
 * @returns {Promise<Array>} List of comparison records
 */
export async function fetchComparisonHistory(limit = 20) {
  const res = await requestApi(`${API_BASE_URL}/resume/history?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch history (HTTP ${res.status})`);
  }
  const json = await res.json();
  if (json.mongoConnected === false) throw new Error('History is offline. Try again when the database reconnects.');
  return json.data || [];
}

/**
 * Retrieve a specific comparison report by MongoDB document ID
 * @param {string} id
 * @returns {Promise<Object>} Comparison record
 */
export async function fetchComparisonById(id) {
  const res = await requestApi(`${API_BASE_URL}/resume/${id}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch comparison with ID ${id}`);
  }
  const json = await res.json();
  return json.data;
}

export async function reportChat(id, signal, message) {
  const response = await requestApi(API_BASE_URL + '/resume/' + encodeURIComponent(id) + '/chat', {
    signal,
    ...(message && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    })
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success || (message ? !body.data?.answer : !Array.isArray(body.data))) {
    throw new Error(body?.error || 'Chat is unavailable. Please try again.');
  }
  return body.data;
}

export async function fetchRoles() {
  const response = await requestApi(API_BASE_URL + '/roles');
  if (!response.ok) throw new Error('Could not load roles.');
  const {data} = await response.json();
  if (!Array.isArray(data) || !data.length) throw new Error('No preset roles available.');
  return data;
}
