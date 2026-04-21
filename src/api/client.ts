import axios from 'axios';

// All requests go to /api/v1 — Vite proxies this to VITE_API_URL (see .env)
export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});
