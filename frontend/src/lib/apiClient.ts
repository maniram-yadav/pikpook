import axios from 'axios';
import { getSession } from 'next-auth/react';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});

// ── Attach access token to every outgoing request ───────────────────────────
apiClient.interceptors.request.use(async (config) => {
  const session = await getSession();
  const s = session as any;
  if (s?.accessToken) {
    config.headers.Authorization = `Bearer ${s.accessToken}`;
  }
  return config;
});

// ── Queue of requests waiting for a token refresh ───────────────────────────
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

function processQueue(err: unknown, token: string | null = null) {
  failedQueue.forEach(({ resolve, reject }) => (err ? reject(err) : resolve(token!)));
  failedQueue = [];
}

// ── On 401: re-read session (NextAuth jwt callback has already refreshed it) ─
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // Concurrent requests: queue them while one refresh round-trip is in flight
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // getSession() hits /api/auth/session, which runs the NextAuth jwt callback.
      // If the access token was expired, the callback already refreshed it and
      // updated the session cookie before returning here.
      const session = await getSession();
      const s = session as any;

      if (s?.error === 'RefreshAccessTokenError' || !s?.accessToken) {
        processQueue(new Error('Session expired'));
        if (typeof window !== 'undefined') window.location.href = '/login';
        return Promise.reject(error);
      }

      const token = s.accessToken as string;
      originalRequest.headers.Authorization = `Bearer ${token}`;
      processQueue(null, token);
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError);
      if (typeof window !== 'undefined') window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
