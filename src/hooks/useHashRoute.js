import { useState, useEffect, useCallback } from 'react';

const VALID_ROUTES = ['dashboard', 'topic', 'proposal', 'bp', 'policy', 'literature', 'weekly', 'defense', 'ai', 'profile'];

function parseHash() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return VALID_ROUTES.includes(hash) ? hash : 'dashboard';
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = '/dashboard';
    }
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((key) => {
    if (VALID_ROUTES.includes(key)) {
      window.location.hash = `/${key}`;
    }
  }, []);

  return [route, navigate];
}