import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Anthropic from 'npm:@anthropic-ai/sdk';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Verify caller
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const { tc_id, photo_path, team_id } = await req.json();

    // Verify user is an active member of this team
    const { data: member } = await supabase
      .from('team_members')
      .select('user_id')
      .eq('team_id', team_id)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (!member) return new Response('Not a team member', { status: 403, headers: corsHeaders });

    // Load team_challenge + challenge details
    const { data: tc } = await supabase
      .from('team_challenges')
      .select('*, challenges(*)')
      .eq('id', tc_id)
      .eq('team_id', team_id)
      .single();

    if (!tc) return new Response('Challenge not found', { status: 404, headers: corsHeaders });
    if (!['active', 'failed'].includes(tc.status)) {
      return new Response('Challenge is not active', { status: 400, headers: corsHeaders });
    }

    // Mark challenge as submitted
    await supabase
      .from('team_challenges')
      .update({ status: 'submitted', submitted_at: new Date().toISOString() })
      .eq('id', tc_id);

    // Download the image for AI analysis
    const { data: fileData } = await supabase.storage
      .from('challenge-submissions')
      .download(photo_path);

    let aiDecision: 'pass' | 'fail' | 'unsure' = 'unsure';
    let aiConfidence = 0;
    let aiReason = '';

    if (fileData && tc.challenges.ai_required) {
      try {
        const arrayBuffer = await fileData.arrayBuffer();
        const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
        const isVideo = photo_path.endsWith('.mp4');

        if (!isVideo) {
          const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });

          const response = await anthropic.messages.create({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 300,
            messages: [{
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: { type: 'base64', media_type: 'image/jpeg', data: base64 },
                },
                {
                  type: 'text',
                  text: `You are verifying a photo challenge submission for a social event game.\n\nChallenge: "${tc.challenges.title}"\nInstructions: "${tc.challenges.instructions}"\nVerification criteria: "${tc.challenges.ai_verification_criteria}"\n\nDoes this photo clearly satisfy the challenge? Be lenient — if there is a reasonable interpretation where the photo meets the criteria, say pass. Only fail if it clearly does not meet the criteria.\n\nRespond with valid JSON only: {"decision": "pass" | "fail" | "unsure", "confidence": 0.0-1.0, "reason": "one sentence explanation"}`,
                },
              ],
            }],
          });

          const raw = response.content[0].type === 'text' ? response.content[0].text : '';
          const parsed = JSON.parse(raw);
          aiDecision = parsed.decision ?? 'unsure';
          aiConfidence = parsed.confidence ?? 0;
          aiReason = parsed.reason ?? '';
        } else {
          // Video submissions go straight to admin review
          aiDecision = 'unsure';
          aiReason = 'Video submission — requires manual review.';
        }
      } catch (err) {
        console.error('AI verification error:', err);
        aiDecision = 'unsure';
        aiReason = 'AI verification failed — queued for manual review.';
      }
    } else if (!tc.challenges.ai_required) {
      // Challenge doesn't need AI — auto-pass
      aiDecision = 'pass';
      aiConfidence = 1;
      aiReason = 'Auto-approved.';
    }

    // Insert submission record
    const { data: submission } = await supabase
      .from('submissions')
      .insert({
        team_challenge_id: tc_id,
        team_id,
        photo_path,
        server_time: new Date().toISOString(),
        device_time: new Date().toISOString(),
        ai_decision: aiDecision,
        ai_confidence: aiConfidence,
        ai_reason: aiReason,
        ai_safety_flag: false,
        final_decision: aiDecision === 'unsure' ? null : aiDecision,
      })
      .select()
      .single();

    let totalPoints = 0;

    if (aiDecision === 'pass') {
      // Calculate speed bonus
      const unlockedAt = new Date(tc.unlocked_at ?? Date.now());
      const submittedAt = new Date();
      const elapsedMins = (submittedAt.getTime() - unlockedAt.getTime()) / 60000;
      const targetMins = tc.challenges.target_time_minutes ?? 30;
      const basePoints = tc.base_points ?? tc.challenges.base_points;

      let speedPoints = 0;
      if (elapsedMins <= targetMins) {
        const ratio = 1 - (elapsedMins / targetMins);
        speedPoints = Math.round(basePoints * 0.5 * ratio);
      }
      totalPoints = basePoints + speedPoints;

      await supabase
        .from('team_challenges')
        .update({
          status: 'passed',
          base_points: basePoints,
          speed_points: speedPoints,
          total_points: totalPoints,
        })
        .eq('id', tc_id);

      // Unlock the next challenge in this team's set
      const { data: nextSetItem } = await supabase
        .from('set_items')
        .select('challenge_id, position')
        .eq('set_id', tc.challenge_set_id ?? (await getTeamChallengeSetId(supabase, team_id)))
        .gt('position', tc.position ?? 0)
        .order('position', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (nextSetItem) {
        const { data: nextChallenge } = await supabase
          .from('challenges')
          .select('base_points')
          .eq('id', nextSetItem.challenge_id)
          .single();

        await supabase.from('team_challenges').insert({
          team_id,
          challenge_id: nextSetItem.challenge_id,
          set_item_id: nextSetItem.id ?? null,
          status: 'active',
          unlocked_at: new Date().toISOString(),
          base_points: nextChallenge?.base_points ?? 100,
        });
      }
    } else if (aiDecision === 'fail') {
      // Revert to active so team can retry
      await supabase
        .from('team_challenges')
        .update({ status: 'failed' })
        .eq('id', tc_id);
    }
    // 'unsure' stays as 'submitted' for admin review

    return new Response(
      JSON.stringify({ decision: aiDecision, reason: aiReason, total_points: totalPoints }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error(err);
    return new Response('Internal server error', { status: 500, headers: corsHeaders });
  }
});

async function getTeamChallengeSetId(supabase: any, teamId: string): Promise<string> {
  const { data } = await supabase
    .from('teams')
    .select('challenge_set_id')
    .eq('id', teamId)
    .single();
  return data?.challenge_set_id ?? '';
}
