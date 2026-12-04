import { api } from './api';

export async function getAdminStats() {
  return api('/admin/stats');
}

export async function getAllUsers() {
  return api('/admin/users');
}

export async function setUserActive(userId, isActive) {
  return api(`/admin/users/${userId}`, { method: 'PATCH', body: { is_active: isActive } });
}

export async function getAllJobs() {
  return api('/admin/jobs');
}
