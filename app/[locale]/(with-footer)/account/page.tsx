import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

/** Backward-compatible alias for the user dashboard. */
export default function Page() {
  redirect('/dashboard');
}
