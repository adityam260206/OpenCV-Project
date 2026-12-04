export const TOKEN_STORAGE_KEY = 'visigesture_auth_token';
const API_BASE = '/api';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}

async function parseResponseSafely(response) {
  const rawText = await response.text();
  if (!rawText) {
    return null;
  }
  try {
    return JSON.parse(rawText);
  } catch {
    return { message: rawText };
  }
}

export class ApiClientError extends Error {
  constructor(message, status = 0, fieldErrors = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token ?? getStoredToken();
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the VisiGesture backend. Confirm the Spring Boot API is running on port 8080.',
      0
    );
  }

  const data = await parseResponseSafely(response);

  if (!response.ok) {
    if (response.status >= 502 && (!data || !data.message)) {
      throw new ApiClientError(
        'Backend proxy error: make sure the Spring Boot API is running on http://localhost:8080.',
        response.status
      );
    }
    const fallbackMessage = `Request failed with status ${response.status}.`;
    throw new ApiClientError(
      data?.message || fallbackMessage,
      response.status,
      data?.fieldErrors || {}
    );
  }

  return data;
}

export function checkHealth() {
  return apiRequest('/hello');
}

export function registerUser({ name, email, mobile, password, confirmPassword }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, mobile, password, confirmPassword },
  });
}

export function loginUser({ identifier, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { identifier, password },
  });
}

export function fetchCurrentUser(token) {
  return apiRequest('/auth/me', {
    method: 'GET',
    token,
  });
}

// ---- Account management ----------------------------------------------------

export function updateProfile({ name, email, mobile }) {
  return apiRequest('/users/me', { method: 'PUT', body: { name, email, mobile } });
}

export function changePassword({ currentPassword, newPassword }) {
  return apiRequest('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } });
}

export function requestPasswordReset(identifier) {
  return apiRequest('/auth/password-reset/request', { method: 'POST', body: { identifier } });
}

export function confirmPasswordReset({ code, newPassword }) {
  return apiRequest('/auth/password-reset/confirm', { method: 'POST', body: { code, newPassword } });
}

// ---- Persistent progress & detection history -------------------------------

export function fetchProgress() {
  return apiRequest('/progress');
}

export function recordPracticePose(pose) {
  return apiRequest('/progress/practice', { method: 'POST', body: { pose } });
}

export function recordQuizScore(score, total) {
  return apiRequest('/progress/quiz', { method: 'POST', body: { score, total } });
}

export function fetchDetections(limit = 30) {
  return apiRequest(`/progress/detections?limit=${encodeURIComponent(limit)}`);
}

export function postDetection({ sign, heuristicScore, engine = 'rules', source = 'web' }) {
  return apiRequest('/progress/detections', {
    method: 'POST',
    body: { sign, heuristicScore, engine, source },
  });
}

export function clearDetections() {
  return apiRequest('/progress/detections', { method: 'DELETE' });
}

// ---- Gloss-to-English translation -------------------------------------------

export function translateGloss(tokens, context = []) {
  return apiRequest('/translate/gloss', { method: 'POST', body: { tokens, context } });
}

export function fetchTranslationStatus() {
  return apiRequest('/translate/status');
}
