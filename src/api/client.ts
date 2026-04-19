import axios from 'axios';

// All requests go to /api/v1 — Vite proxies this to http://localhost:8000
export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});
