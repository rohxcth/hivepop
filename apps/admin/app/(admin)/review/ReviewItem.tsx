'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function ReviewItem({ submission }: { submission: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const challengeTitle = submission.team_challenges?.challenges?.title ?? 'Unknown challenge';
  const teamName = submission.teams?.name ?? 'Unknown team';
  const isDispute = submission.dispute_requested;

  // Build a signed URL for the photo
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  async function loadPhoto() {
    if (photoUrl) return;
    const supabase = createClient();
    const { data } = await supabase.storage
      .from('submissions')
      .createSignedUrl(submission.photo_path, 300);
    setPhotoUrl(data?.signedUrl ?? null);
  }

  async function decide(decision: 'pass' | 'fail') {
    setLoading(true);
    const supabase = createClient();
    const user = (await supabase.auth.getUser()).data.user!;

    await supabase.from('submissions').update({
      final_decision: decision,
      reviewer_id: user.id,
    }).eq('id', submission.id);

    // Update team_challenge status
    if (decision === 'pass') {
      await supabase.from('team_challenges')
        .update({ status: 'passed', base_points: 100 })
        .eq('id', submission.team_challenge_id);
    } else {
      await supabase.from('team_challenges')
        .update({ status: 'failed' })
        .eq('id', submission.team_challenge_id);
    }

    await supabase.from('admin_log').insert({
      action: `submission_${decision}`,
      target_id: submission.id,
      target_type: 'submission',
      details: { team: teamName, challenge: challengeTitle },
    });

    router.refresh();
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-gray-900 text-sm">{challengeTitle}</span>
            {isDispute && (
              <span className="text-xs font-semibold bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">Dispute</span>
            )}
            {submission.ai_safety_flag && (
              <span className="text-xs font-semibold bg-red-50 text-red-700 px-2 py-0.5 rounded-full">Safety flag</span>
            )}
          </div>
          <p className="text-sm text-gray-500">Team: {teamName}</p>
          {submission.ai_decision && (
            <p className="text-xs text-gray-400 mt-1">
              AI: <span className="font-medium">{submission.ai_decision}</span>
              {submission.ai_confidence && ` (${Math.round(submission.ai_confidence * 100)}%)`}
              {submission.ai_reason && ` — ${submission.ai_reason}`}
            </p>
          )}
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={loadPhoto}
            className="border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-gray-50"
          >
            View photo
          </button>
          <button
            onClick={() => decide('pass')}
            disabled={loading}
            className="bg-green-50 border border-green-200 text-green-700 px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-green-100 disabled:opacity-50"
          >
            Pass
          </button>
          <button
            onClick={() => decide('fail')}
            disabled={loading}
            className="bg-red-50 border border-red-200 text-red-500 px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-red-100 disabled:opacity-50"
          >
            Fail
          </button>
        </div>
      </div>

      {photoUrl && (
        <div className="mt-4">
          <img src={photoUrl} alt="Submission" className="max-h-64 rounded-xl object-cover border border-gray-100" />
        </div>
      )}
    </div>
  );
}
