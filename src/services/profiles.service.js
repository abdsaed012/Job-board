import { api } from './api';

// The profile is created by the server during sign up, so this only returns the current one.
export async function getProfile() {
  return api('/profiles/me');
}

export async function updateProfile(_userId, patch) {
  return api('/profiles/me', { method: 'PATCH', body: patch });
}
