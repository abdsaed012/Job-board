import { api } from '../api';

export async function createJob(jobData) {
  return api('/jobs', { method: 'POST', body: jobData });
}

export async function updateJob(id, patch) {
  return api(`/jobs/${id}`, { method: 'PATCH', body: patch });
}

export async function deleteJob(id) {
  return api(`/jobs/${id}`, { method: 'DELETE' });
}

export async function getJobById(id) {
  return api(`/jobs/${id}`);
}

// Open jobs only (status open and closing date not passed), newest first.
export async function getAllJobs() {
  return api('/jobs');
}

export async function getMyJobs() {
  return api('/jobs/mine');
}
