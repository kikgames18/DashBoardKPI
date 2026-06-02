export interface DashboardLocationState {
  page: string;
  params: URLSearchParams;
}

function normalizeHash(hash: string) {
  return hash.startsWith('#') ? hash.slice(1) : hash;
}

export function getDashboardLocationState(hash = window.location.hash): DashboardLocationState {
  const normalized = normalizeHash(hash);
  const [pagePart, queryPart = ''] = normalized.split('?');
  const page = pagePart || 'dashboard';
  const params = new URLSearchParams(queryPart);

  return { page, params };
}

export function navigateToDashboard(
  page: string,
  params?: Record<string, string | number | null | undefined>,
) {
  const searchParams = new URLSearchParams();

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        searchParams.set(key, String(value));
      }
    });
  }

  const query = searchParams.toString();
  const targetHash = `#${page}${query ? `?${query}` : ''}`;

  if (window.location.hash === targetHash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }

  window.location.hash = targetHash;
}
