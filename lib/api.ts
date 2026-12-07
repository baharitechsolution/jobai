export const getBaseUrl = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    const raw = process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/+$/, '');
    return raw.endsWith('/api') ? raw : `${raw}/api`;
  }
  if (typeof window !== 'undefined') {
    return `http://${window.location.hostname}:8000/api`;
  }
  return 'http://127.0.0.1:8000/api';
};

export const getMediaUrl = (path?: string) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }

  const baseUrl = getBaseUrl().replace(/\/api\/?$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
};

/**
 * Returns the correct API URL:
 * Calls backend directly at http://localhost:8000/api (FastAPI has full CORS enabled)
 * for maximum throughput and zero proxy buffering delay.
 */
export const getApiUrl = (endpoint: string) => {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${getBaseUrl()}${cleanEndpoint}`;
};

export interface ApiErrorResponse {
  detail?: string | Array<{ msg: string; loc: string[] }>;
  message?: string;
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('access_token');
  if (!token) return null;
  if (isTokenExpired(token)) {
    removeAuthToken();
    return null;
  }
  return token;
}

export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('access_token', token);
  }
}

import { useAppStore } from '@/lib/store/useAppStore';

export function removeAuthToken() {
  if (typeof window !== 'undefined') {
    const keysToRemove = [
      'access_token',
      'user_role',
      'user_id',
      'user_email',
      'user_name',
      'isPerusahaanLoggedIn',
      'isPelamarLoggedIn',
      'isCampusLoggedIn',
      'isAdminLoggedIn',
      'candidateCvData',
      'candidateCvCreated',
      'app-storage',
      'pendingRegistrationStatus',
      'pendingCompanyName',
      'pendingNibNumber',
      'pendingHrName',
      'pendingWhatsapp',
    ];
    keysToRemove.forEach((key) => localStorage.removeItem(key));
    try {
      sessionStorage.clear();
    } catch {}
    try {
      useAppStore.getState().logout();
    } catch {}
    window.dispatchEvent(new Event('auth_state_changed'));
  }
}

export function parseErrorMessage(error: any): string {
  if (typeof error === 'string') return error;
  if (error?.data?.detail) {
    if (typeof error.data.detail === 'string') {
      return error.data.detail;
    }
    if (Array.isArray(error.data.detail)) {
      return error.data.detail.map((item: any) => item.msg || JSON.stringify(item)).join(', ');
    }
  }
  if (error?.message) return error.message;
  return 'Terjadi kesalahan pada server. Silakan coba lagi.';
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit & { isFormData?: boolean } = {}
): Promise<T> {
  const token = getAuthToken();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  // Only set Content-Type if not sending FormData
  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = getApiUrl(endpoint);

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      removeAuthToken();

      const isPublicPage = typeof window !== 'undefined' &&
        (window.location.pathname === '/' ||
          window.location.pathname === '/about' ||
          window.location.pathname === '/terms' ||
          window.location.pathname === '/privacy' ||
          window.location.pathname === '/companies' ||
          window.location.pathname.startsWith('/companies/'));

      if (!isPublicPage) {
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          const isPelamar = window.location.pathname.startsWith('/applicant');
          const isAdmin = window.location.pathname.startsWith('/admin');
          const isCampus = window.location.pathname.startsWith('/campus');
          const isPerusahaan = window.location.pathname.startsWith('/jobs') || window.location.pathname.startsWith('/pipeline');

          if (isAdmin) {
            window.location.href = '/admin/login';
          } else if (isPelamar) {
            window.location.href = '/applicant/login';
          } else if (isCampus) {
            window.location.href = '/campus/login';
          } else if (isPerusahaan) {
            window.location.href = '/perusahaan/login';
          } else {
            window.location.href = '/login';
          }
        }
      }
    }

    let responseData: any = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    if (!response.ok) {
      const errorMsg =
        typeof responseData === 'object' && responseData?.detail
          ? typeof responseData.detail === 'string'
            ? responseData.detail
            : JSON.stringify(responseData.detail)
          : response.statusText || 'Request failed';
      throw new ApiError(errorMsg, response.status, responseData);
    }

    return responseData as T;
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    const msg = err?.message || 'Gagal terhubung ke server';
    console.warn(`[apiRequest] Notice for ${url}:`, msg);
    throw new ApiError(msg, 0);
  }
}

export const api = {
  get: <T = any>(endpoint: string, options?: RequestInit) =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestInit) => {
    const isFormData = body instanceof FormData;
    return apiRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body: isFormData ? body : JSON.stringify(body),
      isFormData,
    });
  },

  put: <T = any>(endpoint: string, body?: any, options?: RequestInit) => {
    const isFormData = body instanceof FormData;
    return apiRequest<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: isFormData ? body : JSON.stringify(body),
      isFormData,
    });
  },

  delete: <T = any>(endpoint: string, options?: RequestInit) =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),
};

export default api;
