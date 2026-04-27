import { redirect } from 'next/navigation';

interface PageProps {
  params: { id: string };
}

export default function StudentPage({ params }: PageProps) {
  redirect(`/admin/students/${params.id}/profile`);
}
