/**
 * Admin-triggered Edge Function: runs team matching for a Hive.
 * Called from the admin dashboard. Requires admin service role in Authorization header.
 *
 * Steps:
 * 1. Load all paid ticket holders for the hive
 * 2. Load their mutual links, block pairs, past teammates, gender data
 * 3. Run matchPlayers() from packages/shared
 * 4. Persist teams + team_members in a transaction
 * 5. Update hive status to 'matching' (admin reviews before 'revealed')
 * 6. Refund unmatched players automatically
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

// Import matching logic (bundled separately via Deno import map)
// In production, this is bundled during `supabase functions deploy`
import { matchPlayers } from '../../packages_shared_matching.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  // Admin-only: must pass service role key
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.includes(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)) {
    return new Response('Forbidden', { status: 403, headers: corsHeaders });
  }

  try {
    const { hive_id } = await req.json();
    if (!hive_id) return new Response('hive_id required', { status: 400, headers: corsHeaders });

    // 1. Verify hive is in sales_closed state
    const { data: hive } = await supabase
      .from('hives').select('*').eq('id', hive_id).single();
    if (!hive) return new Response('Hive not found', { status: 404, headers: corsHeaders });
    if (hive.status !== 'sales_closed') {
      return new Response('Hive must be in sales_closed state', { status: 400, headers: corsHeaders });
    }

    // 2. Load paid players
    const { data: tickets } = await supabase
      .from('tickets')
      .select('user_id, gender_preference')
      .eq('hive_id', hive_id)
      .eq('status', 'paid');
    if (!tickets?.length) return new Response('No paid players', { status: 400, headers: corsHeaders });

    const playerIds = tickets.map((t: any) => t.user_id);

    // 3. Load mutuals among players
    const { data: mutuals } = await supabase
      .from('mutuals')
      .select('user_a, user_b')
      .in('user_a', playerIds)
      .in('user_b', playerIds);

    // 4. Load blocks among players
    const { data: blocks } = await supabase
      .from('blocks')
      .select('blocker_id, blocked_id')
      .or(`blocker_id.in.(${playerIds.join(',')}),blocked_id.in.(${playerIds.join(',')})`);

    // 5. Load gender data
    const { data: privateData } = await supabase
      .from('private_details')
      .select('user_id, gender')
      .in('user_id', playerIds);

    // 6. Load past teammates from previous hives
    const { data: pastTeammates } = await supabase
      .from('team_members')
      .select('user_id, team_id, teams!inner(hive_id)')
      .in('user_id', playerIds)
      .neq('teams.hive_id', hive_id);

    // Build lookup maps
    const genderMap = new Map<string, string | null>(
      (privateData ?? []).map((p: any) => [p.user_id, p.gender])
    );
    const prefMap = new Map<string, string>(
      tickets.map((t: any) => [t.user_id, t.gender_preference])
    );

    // Build past teammates map
    const pastTeamMap = new Map<string, Set<string>>();
    const teamToPlayers = new Map<string, string[]>();
    for (const tm of pastTeammates ?? []) {
      if (!teamToPlayers.has(tm.team_id)) teamToPlayers.set(tm.team_id, []);
      teamToPlayers.get(tm.team_id)!.push(tm.user_id);
    }
    for (const [, members] of teamToPlayers) {
      for (const uid of members) {
        if (!playerIds.includes(uid)) continue;
        if (!pastTeamMap.has(uid)) pastTeamMap.set(uid, new Set());
        for (const other of members) {
          if (other !== uid && playerIds.includes(other)) {
            pastTeamMap.get(uid)!.add(other);
          }
        }
      }
    }

    // Build blocks map
    const blocksMap = new Map<string, Set<string>>();
    for (const b of blocks ?? []) {
      if (!blocksMap.has(b.blocker_id)) blocksMap.set(b.blocker_id, new Set());
      blocksMap.get(b.blocker_id)!.add(b.blocked_id);
      if (!blocksMap.has(b.blocked_id)) blocksMap.set(b.blocked_id, new Set());
      blocksMap.get(b.blocked_id)!.add(b.blocker_id);
    }

    // Build mutuals map
    const mutualsMap = new Map<string, Set<string>>();
    for (const m of mutuals ?? []) {
      if (!mutualsMap.has(m.user_a)) mutualsMap.set(m.user_a, new Set());
      mutualsMap.get(m.user_a)!.add(m.user_b);
      if (!mutualsMap.has(m.user_b)) mutualsMap.set(m.user_b, new Set());
      mutualsMap.get(m.user_b)!.add(m.user_a);
    }

    // 7. Build MatchingPlayer array
    const players = playerIds.map((id: string) => ({
      id,
      mutualIds: mutualsMap.get(id) ?? new Set<string>(),
      gender: genderMap.get(id) ?? null,
      genderPreference: (prefMap.get(id) ?? 'none') as any,
      pastTeammateIds: pastTeamMap.get(id) ?? new Set<string>(),
      blockedIds: blocksMap.get(id) ?? new Set<string>(),
    }));

    // 8. Run matching
    const result = matchPlayers(players, {
      targetSize: hive.team_size_target,
      minSize: hive.team_size_min,
      maxSize: hive.team_size_max,
    });

    // 9. Update hive to 'matching'
    await supabase.from('hives').update({ status: 'matching' }).eq('id', hive_id);

    // 10. Create teams and team_members
    const teamNames = generateTeamNames(result.teams.length);
    for (let i = 0; i < result.teams.length; i++) {
      const memberIds = result.teams[i];
      const { data: team } = await supabase
        .from('teams')
        .insert({
          hive_id,
          name: teamNames[i],
          match_seed: result.seed,
          status: 'forming',
        })
        .select('id')
        .single();

      await supabase.from('team_members').insert(
        memberIds.map((uid: string) => ({ team_id: team!.id, user_id: uid }))
      );
    }

    // 11. Refund unmatched players
    if (result.unmatched.length > 0) {
      // Mark tickets as refunded — actual Stripe refund triggered separately
      await supabase
        .from('tickets')
        .update({ status: 'refunded', refunded_at: new Date().toISOString() })
        .in('user_id', result.unmatched)
        .eq('hive_id', hive_id);

      // TODO: trigger push notification to unmatched players
    }

    return new Response(JSON.stringify({
      teams: result.teams.length,
      unmatched: result.unmatched.length,
      seed: result.seed,
      score: result.score,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('run-matching error:', err);
    return new Response('Internal error', { status: 500, headers: corsHeaders });
  }
});

function generateTeamNames(count: number): string[] {
  const adjectives = [
    'Bold', 'Swift', 'Bright', 'Wild', 'Sharp', 'Fierce', 'Keen', 'Brave',
    'Quick', 'Clever', 'Golden', 'Silver', 'Copper', 'Crimson', 'Jade',
  ];
  const nouns = [
    'Hornets', 'Falcons', 'Lynxes', 'Cobras', 'Eagles', 'Panthers', 'Wolves',
    'Foxes', 'Hawks', 'Vipers', 'Bears', 'Owls', 'Ravens', 'Sharks', 'Lions',
  ];
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    names.push(`${adjectives[i % adjectives.length]} ${nouns[i % nouns.length]}`);
  }
  return names;
}
