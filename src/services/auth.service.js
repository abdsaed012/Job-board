import { api, asErrorObject } from './api';

export async function signUp({ email, password, full_name, role, organization_name }) {
  const { data, error } = await api('/auth/register', {
    method: 'POST',
    body: { email, password, full_name, role, organization_name },
  });
  if (error) return { data: null, error: asErrorObject(error) };
  return {
    data: { user: data.user, profile: data.profile, session: { user: data.user } },
    error: null,
  };
}

export async function signIn(email, password) {
  const { data, error } = await api('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (error) return { data: null, error: asErrorObject(error) };
  return {
    data: { user: data.user, profile: data.profile, session: { user: data.user } },
    error: null,
  };
}

export async function signOut() {
  const { error } = await api('/auth/logout', { method: 'POST' });
  return { error: asErrorObject(error) };
}

// Returns the logged-in user and profile from the login cookie (or nulls).
export async function getSession() {
  const { data, error } = await api('/auth/me');
  if (error) return { data: { session: null, profile: null }, error: asErrorObject(error) };
  return {
    data: {
      session: data?.user ? { user: data.user } : null,
      profile: data?.profile ?? null,
    },
    error: null,
  };
}
