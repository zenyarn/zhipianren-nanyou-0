import { HomePageClient } from '@/components/home/home-page-client';
import { getCurrentUser } from '@/lib/auth-session';

export default async function Home() {
  const currentUser = await getCurrentUser();

  return <HomePageClient currentUser={currentUser} />;
}
