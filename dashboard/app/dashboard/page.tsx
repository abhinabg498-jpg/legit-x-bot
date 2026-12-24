// language: TypeScript, dashboard — /dashboard index redirects to server list
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function DashboardIndex() {
  redirect('/dashboard/servers');
}
