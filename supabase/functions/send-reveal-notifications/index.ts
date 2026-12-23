/**
 * Admin-triggered: send push notifications for team reveal.
 * Called after admin approves matching. Updates hive status to 'revealed'.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.includes(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)) {
    return new Response('Forbidden', { status: 403, headers: corsHeaders });
  }

  const { hive_id } = await req.json();

  // Get all teams for this hive
  const { data: teams } = await supabase
    .from('teams')
    .select('id, name')
    .eq('hive_id', hive_id);

  if (!teams?.length) return new Response('No teams', { status: 400, headers: corsHeaders });

  // Get all team members with push tokens
  const teamIds = teams.map((t: any) => t.id);
  const { data: members } = await supabase
    .from('team_members')
    .select('user_id, team_id')
    .in('team_id', teamIds)
    .eq('status', 'active');

  const teamNameMap = new Map(teams.map((t: any) => [t.id, t.name]));

  // Create notification records (actual push sending via Expo handled separately)
  const notifications = (members ?? []).map((m: any) => ({
    user_id: m.user_id,
    title: 'Your team is revealed! 🐝',
    body: `You're in ${teamNameMap.get(m.team_id)}. Meet your team and start chatting!`,
    data: { type: 'team_reveal', hive_id, team_id: m.team_id },
  }));

  if (notifications.length > 0) {
    await supabase.from('notifications').insert(notifications);
  }

  // Update hive status to revealed
  await supabase.from('hives').update({ status: 'revealed' }).eq('id', hive_id);

  return new Response(JSON.stringify({ notified: notifications.length }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
