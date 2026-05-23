export function withYear(path: string, yearId: string): string {
  const [base, query] = path.split('?');
  const params = new URLSearchParams(query);
  params.set('year', yearId);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
