export const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:9000/api/v1';

// FastAPI returns `detail` as a string, or as a list for validation errors.
export async function errorDetail(response) {
  const fallback = `Server error (${response.status})`;
  try {
    const { detail } = await response.json();
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map((e) => `${e.loc?.at(-1) ?? 'request'}: ${e.msg}`).join('; ');
    }
  } catch {
    // The body was not JSON.
  }
  return fallback;
}
