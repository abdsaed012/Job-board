// Small helper for calling our own backend (/api). The login cookie is sent automatically.
export async function api(path, { method = 'GET', body } = {}) {
  try {
    const res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    let json = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    if (!res.ok) {
      return { data: null, error: json?.error || `Request failed (${res.status})` };
    }
    return { data: json?.data !== undefined ? json.data : json, error: null };
  } catch {
    return { data: null, error: 'Cannot reach the server. Check your internet connection.' };
  }
}

// Errors in the old Supabase code were objects with a .message; keep that shape for auth.
export function asErrorObject(error) {
  return error ? { message: String(error) } : null;
}
