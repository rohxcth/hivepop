'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const STATUS_ACTIONS: Record<string, { label: string; next: string; confirm?: string }[]> = {
  draft: [{ label: 'Announce', next: 'announced' }],
  announced: [{ label: 'Open sales', next: 'on_sale' }],
  on_sale: [
    { label: 'Close sales', next: 'sales_closed', confirm: 'Close ticket sales? This cannot be undone.' },
    { label: 'Cancel Hive', next: 'cancelled', confirm: 'Cancel this Hive? All paid tickets will need refunding.' },
  ],
  sales_closed: [{ label: 'Run matching →', next: 'matching' }],
  matching: [{ label: 'Approve & reveal teams', next: 'revealed', confirm: 'Reveal teams to all players? This will send push notifications.' }],
  revealed: [{ label: 'Start Hive', next: 'live', confirm: 'Start the Hive? All team clocks will begin.' }],
  live: [
    { label: 'Pause Hive', next: 'paused' },
    { label: 'End Hive', next: 'reviewing', confirm: 'End the Hive and move to review?' },
  ],
  paused: [{ label: 'Resume Hive', next: 'live' }],
  reviewing: [{ label: 'Mark finished', next: 'finished', confirm: 'Finalise results? This publishes the leaderboard.' }],
};

export function HiveActions({ hive, paidCount }: { hive: any; paidCount: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const actions = STATUS_ACTIONS[hive.status] ?? [];

  async function transition(next: string, confirm?: string) {
    if (confirm && !window.confirm(confirm)) return;
    setLoading(true);
    setError('');

    // For matching, call the Edge Function
    if (next === 'matching') {
      try {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/run-matching`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session?.access_token}`,
            },
            body: JSON.stringify({ hive_id: hive.id }),
          }
        );
        const data = await res.json();
        if (!res.ok) { setError(data.message ?? 'Matching failed'); setLoading(false); return; }
        alert(`Matching complete: ${data.teams} teams, ${data.unmatched} unmatched players refunded.`);
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
        return;
      }
    }

    // For reveal, call the reveal notification function
    if (next === 'revealed') {
      try {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-reveal-notifications`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session?.access_token}`,
            },
            body: JSON.stringify({ hive_id: hive.id }),
          }
        );
        // Status updated by function
        setLoading(false);
        router.refresh();
        return;
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
        return;
      }
    }

    // Default: update status directly (admin only)
    const supabase = createClient();
    const { error: err } = await supabase
      .from('hives')
      .update({ status: next })
      .eq('id', hive.id);

    setLoading(false);
    if (err) { setError(err.message); return; }
    router.refresh();
  }

  if (hive.status === 'cancelled' || hive.status === 'finished') return null;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">Actions</h2>
      <div className="flex flex-wrap gap-3">
        {actions.map((action) => (
          <button
            key={action.next}
            onClick={() => transition(action.next, action.confirm)}
            disabled={loading}
            className="bg-[#1C2DB4] text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90"
          >
            {loading ? 'Working…' : action.label}
          </button>
        ))}

        {/* Always available: cancel (unless already finished/cancelled) */}
        {!['cancelled', 'finished', 'draft', 'announced'].includes(hive.status) && (
          <button
            onClick={() => transition('cancelled', `Cancel this Hive? ${paidCount} paid tickets will need refunding.`)}
            disabled={loading}
            className="border border-red-200 text-red-500 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:bg-red-50"
          >
            Cancel Hive
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
    </div>
  );
}
