import { getAllAcademicYearsAction, getTermsByAcademicYearAction } from '@/modules/academic/actions';
import TermsPageClient from './terms-page-client';

interface PageProps {
  searchParams: Promise<{ yearId?: string }>;
}

export default async function TermsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const yearId = params.yearId;

  // Server-side initial data fetch - for fast first render
  let initialTerms: any[] = [];
  let yearLabel = '';

  if (yearId) {
    const yearsResult = await getAllAcademicYearsAction();
    if (yearsResult.success && yearsResult.data) {
      const years = yearsResult.data as any[];
      const year = years.find((y: any) => y.id === yearId);
      yearLabel = year?.label || '';
    }

    const termsResult = await getTermsByAcademicYearAction(yearId);
    if (termsResult.success && termsResult.data) {
      initialTerms = termsResult.data as any[];
    }
  }

  return (
    <TermsPageClient
      yearId={yearId}
      yearLabel={yearLabel}
    />
  );
}