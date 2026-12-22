import { redirect } from 'next/navigation';

// Root redirects to the (admin) group dashboard
export default function RootPage() {
  redirect('/dashboard');
}
