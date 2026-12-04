import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'visigesture_token';
const URL_KEY = 'visigesture_api_url';

// Android emulator reaches the host machine at 10.0.2.2; on a real phone use the PC's LAN IP.
export const DEFAULT_API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';

const memory = {};
async function getItem(key) {
  if (Platform.OS === 'web') return memory[key] ?? null;
  return SecureStore.getItemAsync(key);
}
async function setItem(key, value) {
  if (Platform.OS === 'web') {
    memory[key] = value;
    return;
  }
  if (value == null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}

export async function getApiUrl() {
  return (await getItem(URL_KEY)) || DEFAULT_API_URL;
}

export async function setApiUrl(url) {
  await setItem(URL_KEY, url.trim().replace(/\/+$/, ''));
}

export const getToken = () => getItem(TOKEN_KEY);
export const setToken = (token) => setItem(TOKEN_KEY, token);

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const base = await getApiUrl();
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res;
  try {
    res = await fetch(`${base}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error(`Cannot reach the VisiGesture API at ${base}. Check the server address.`);
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status}).`);
  return data;
}

export async function login(identifier, password) {
  const res = await request('/auth/login', { method: 'POST', body: { identifier, password }, auth: false });
  await setToken(res.token);
  return res.user;
}

export const fetchMe = () => request('/auth/me');
export const fetchProgress = () => request('/progress');
export const fetchDetections = (limit = 15) => request(`/progress/detections?limit=${limit}`);
export const logout = () => setToken(null);
