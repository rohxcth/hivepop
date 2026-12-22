import { createClient } from '@/lib/supabase/server';
import { ReviewItem } from './ReviewItem';

export default async function ReviewQueuePage() {
  const supabase = await createClient();

  const { data: submissions } = await supabase
    .from('submissions')
    .select('*, team_challenges(team_id, challenge_id, challenges(title)), teams(name)')
    .or('ai_decision.eq.unsure,dispute_requested.eq.true')
    .is('final_decision', null)
    .order('created_at', { ascending: true })
    .limit(50);

  const items = submissions ?? [];

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Review queue</h1>
        <span className="text-sm font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
          {items.length} pending
        </span>
      </div>

      {items.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <p className="text-gray-400 text-sm">Queue is empty. Great work!</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {items.map((sub: any) => <ReviewItem key={sub.id} submission={sub} />)}
      </div>
    </div>
  );
}
