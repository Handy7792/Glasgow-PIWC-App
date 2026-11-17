import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// In-memory cache for GET requests
const apiCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 60 * 1000; // 60 seconds

export const isSuperPortalPath = (path?: string | null): boolean => {
  if (!path) return false;
  return (
    path.startsWith('/admin') ||
    path.startsWith('/churches') ||
    path.startsWith('/users') ||
    path.startsWith('/media') ||
    path.startsWith('/feedback') ||
    path.startsWith('/legal') ||
    path.startsWith('/notifications')
  );
};

export const getActivePortalContext = (): 'super' | 'church' => {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname;
    if (isSuperPortalPath(pathname)) {
      return 'super';
    }
    if (pathname.startsWith('/church') || pathname.startsWith('/charch')) {
      return 'church';
    }
    const sessionPortal = sessionStorage.getItem('portal_mode');
    if (sessionPortal === 'super' || sessionPortal === 'church') {
      return sessionPortal;
    }
  }

  // Fallback based on cookies
  const hasSuperToken = !!Cookies.get('super_token');
  const hasChurchToken = !!Cookies.get('church_token') || !!Cookies.get('token');

  if (hasSuperToken && !hasChurchToken) {
    return 'super';
  }
  return 'church';
};

export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const method = (options.method || 'GET').toUpperCase();
  const portal = getActivePortalContext();
  const cacheKey = `${portal}:${method}:${endpoint}`;

  // Return cached data for GET requests if valid (unless disabled)
  if (method === 'GET' && options.cache !== 'no-store') {
    const cached = apiCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
  }

  // If mutation, clear cache
  if (method !== 'GET') {
    apiCache.clear();
  }

  const isSuper = portal === 'super';
  const token = isSuper
    ? (Cookies.get('super_token') || Cookies.get('token'))
    : (Cookies.get('church_token') || Cookies.get('token'));

  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', token.startsWith('Bearer') ? token : `Bearer ${token}`);
  }

  // Auto-forward active church ID
  const activeChurchId = isSuper
    ? Cookies.get('super_active_church_id')
    : (Cookies.get('church_active_church_id') || Cookies.get('active_church_id'));

  if (activeChurchId && !headers.has('x-church-id')) {
    headers.set('x-church-id', activeChurchId);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle 401 Unauthorized for token refresh
  if (response.status === 401 && endpoint !== '/auth/login' && endpoint !== '/auth/refresh') {
    const refreshToken = isSuper
      ? Cookies.get('super_refreshToken')
      : (Cookies.get('church_refreshToken') || Cookies.get('refreshToken'));

    if (refreshToken) {
      try {
        const refreshResponse = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          const newToken = refreshData.data.accessToken;
          const newRefreshToken = refreshData.data.refreshToken;

          if (isSuper) {
            Cookies.set('super_token', newToken, { expires: 7 });
            if (newRefreshToken) {
              Cookies.set('super_refreshToken', newRefreshToken, { expires: 7 });
            }
          } else {
            Cookies.set('church_token', newToken, { expires: 7 });
            Cookies.set('token', newToken, { expires: 7 });
            if (newRefreshToken) {
              Cookies.set('church_refreshToken', newRefreshToken, { expires: 7 });
              Cookies.set('refreshToken', newRefreshToken, { expires: 7 });
            }
          }

          // Retry the original request
          headers.set('Authorization', `Bearer ${newToken}`);
          response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers,
          });
        } else {
          // Refresh failed, clean tokens for this portal only
          if (isSuper) {
            Cookies.remove('super_token');
            Cookies.remove('super_refreshToken');
            Cookies.remove('super_active_church_id');
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem('super_user');
            }
          } else {
            Cookies.remove('church_token');
            Cookies.remove('church_refreshToken');
            Cookies.remove('church_active_church_id');
            Cookies.remove('token');
            Cookies.remove('refreshToken');
            Cookies.remove('active_church_id');
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem('church_user');
            }
          }
        }
      } catch (err) {
        // Ignore refresh network error
      }
    } else {
      if (isSuper) {
        Cookies.remove('super_token');
        Cookies.remove('super_refreshToken');
        Cookies.remove('super_active_church_id');
      } else {
        Cookies.remove('church_token');
        Cookies.remove('church_refreshToken');
        Cookies.remove('church_active_church_id');
        Cookies.remove('token');
        Cookies.remove('refreshToken');
        Cookies.remove('active_church_id');
      }
    }
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || 'API request failed');
  }

  if (method === 'GET' && options.cache !== 'no-store') {
    apiCache.set(cacheKey, { data, timestamp: Date.now() });
  }

  return data;
};
