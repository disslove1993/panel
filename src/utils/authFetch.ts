// Authenticated fetch helper holding Bearer session token strictly in memory (never localStorage)

let inMemoryAuthToken = '';
let unauthorizedHandler: (() => void) | null = null;
let interceptorInstalled = false;

export function setAuthToken(token: string) {
  inMemoryAuthToken = (token || '').trim();
}

export function getAuthToken(): string {
  return inMemoryAuthToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function isProtectedPath(urlStr: string): boolean {
  return (
    urlStr.startsWith('/api/sanaei') ||
    urlStr.startsWith('/api/bridge/admin') ||
    urlStr.startsWith('/api/reseller') ||
    urlStr.startsWith('/api/auth/')
  );
}

const nativeFetch: typeof window.fetch =
  typeof window !== 'undefined' && typeof window.fetch === 'function'
    ? window.fetch.bind(window)
    : fetch;

export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const isProtected = isProtectedPath(urlStr);

  const nextInit: RequestInit = {
    ...(init || {}),
    credentials: init?.credentials || 'same-origin',
  };

  const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  nextInit.headers = headers;

  const response = await nativeFetch(input, nextInit);

  if (
    response.status === 401 &&
    isProtected &&
    !urlStr.startsWith('/api/auth/login') &&
    !urlStr.startsWith('/api/auth/setup-admin') &&
    !urlStr.startsWith('/api/auth/status')
  ) {
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  return response;
}

export function installAuthenticatedFetchInterceptor() {
  if (interceptorInstalled || typeof window === 'undefined') return;
  interceptorInstalled = true;

  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (desc && desc.writable === false && !desc.configurable) {
      return;
    }
    Object.defineProperty(window, 'fetch', {
      configurable: true,
      writable: true,
      value: authFetch,
    });
  } catch {
    // Some locked-down environments expose window.fetch as a read-only getter; authFetch works directly.
  }
}
