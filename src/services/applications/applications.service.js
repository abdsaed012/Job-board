import { api } from '../api';

export async function createApplication({ job_id, message, cv_link }) {
  return api('/applications', { method: 'POST', body: { job_id, message, cv_link } });
}

export async function getApplicationsBySeeker() {
  return api('/applications/mine');
}

export async function getApplicationsForJob(jobId) {
  return api(`/jobs/${jobId}/applications`);
}

export async function checkApplicationExists(jobId) {
  if (!jobId) return { data: false, error: null };
  return api(`/applications/exists?job_id=${encodeURIComponent(jobId)}`);
}

export async function getApplicationsCountForEmployer(employerId) {
  if (!employerId) return { data: 0, error: null };
  return api('/applications/count');
}

export async function getApplicationsCountForJobs(jobIds) {
  if (!jobIds || jobIds.length === 0) return { data: 0, error: null };
  return api('/applications/count', { method: 'POST', body: { job_ids: jobIds } });
}

export async function updateApplicationStatus(applicationId, status) {
  return api(`/applications/${applicationId}/status`, { method: 'PATCH', body: { status } });
}
