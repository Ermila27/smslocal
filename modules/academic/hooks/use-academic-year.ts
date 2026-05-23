import { useSearchParams } from 'next/navigation';

/**
 * Minimal utility hook for Academic Year persistence in the URL.
 * 
 * Rules:
 * 1. Read-only access to yearId from URL.
 * 2. Pure URL helpers for link preservation.
 * 3. NO data fetching, NO state, NO orchestration.
 */
export function useAcademicYear() {
  const searchParams = useSearchParams();
  const yearId = searchParams.get('year');

  /**
   * Appends the current yearId to a URL, stripping any existing year param first.
   */
  const withYear = (url: string) => {
    if (!yearId) return url;
    const [path, query] = url.split('?');
    const params = new URLSearchParams(query);
    params.set('year', yearId);
    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
  };

  /**
   * Replaces or sets the yearId in a URL string.
   */
  const replaceYear = (url: string, newYearId: string) => {
    const [path, query] = url.split('?');
    const params = new URLSearchParams(query);
    params.set('year', newYearId);
    return `${path}?${params.toString()}`;
  };

  return {
    yearId,
    withYear,
    replaceYear,
  };
}
