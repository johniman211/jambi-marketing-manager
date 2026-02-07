import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DashboardLayout from '@/components/layout/DashboardLayout';

async function checkOnboarding(userId: string) {
  const supabase = createClient();
  
  // Check if user has an org
  const { data: membership } = await supabase
    .from('org_members')
    .select('org_id')
    .eq('user_id', userId)
    .single();

  if (!membership) {
    return { needsOnboarding: true, orgId: null };
  }

  // Check if onboarding is complete
  const { data: profile } = await supabase
    .from('founder_profiles')
    .select('onboarding_completed, understanding_approved')
    .eq('org_id', membership.org_id)
    .single();

  if (!profile || !profile.onboarding_completed || !profile.understanding_approved) {
    return { needsOnboarding: true, orgId: membership.org_id };
  }

  return { needsOnboarding: false, orgId: membership.org_id };
}

export default async function DashboardLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { needsOnboarding } = await checkOnboarding(user.id);

  if (needsOnboarding) {
    redirect('/onboarding');
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
