'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function MatchingControls({ hive, teamsCount, ticketsCount }: {
  hive: any; teamsCount: number; ticketsCount: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState('');

  async function runMatching() {
    if (!confirm(`Run matching for ${ticketsCount} paid players? This will update the hive to 'matching' status.`)) return;
    setLoading(true);
    setLog('Running matching algorithm…');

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
      if (!res.ok) {
        setLog(`Error: ${data.message ?? 'Matching failed'}`);
        setLoading(false);
        return;
      }

      setLog(`✓ ${data.teams} teams formed · ${data.unmatched} players unmatched · seed: ${data.seed}`);
      router.refresh();
    } catch (err: any) {
      setLog(`Error: ${err.message}`);
    }
    setLoading(false);
  }

  async function approveAndReveal() {
    if (!confirm('Approve these teams and send reveal notifications to all players?')) return;
    setLoading(true);
    setLog('Sending reveal notifications…');

    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      const res = await fetch(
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

      const data = await res.json();
      if (!res.ok) {
        setLog(`Error: ${data.message ?? 'Reveal failed'}`);
        setLoading(false);
        return;
      }

      setLog(`✓ ${data.notified} players notified. Hive is now revealed.`);
      router.refresh();
    } catch (err: any) {
      setLog(`Error: ${err.message}`);
    }
    setLoading(false);
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">Matching controls</h2>

      <div className="flex gap-3 flex-wrap">
        {hive.status === 'sales_closed' && (
          <button
            onClick={runMatching}
            disabled={loading}
            className="bg-[#1C2DB4] text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90"
          >
            {loading ? 'Running…' : 'Run matching'}
          </button>
        )}

        {hive.status === 'matching' && teamsCount > 0 && (
          <>
            <button
              onClick={runMatching}
              disabled={loading}
              className="border border-[#1C2DB4] text-[#1C2DB4] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:bg-[#E8EAFB]"
            >
              Re-run matching
            </button>
            <button
              onClick={approveAndReveal}
              disabled={loading}
              className="bg-[#1C2DB4] text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90"
            >
              Approve & reveal teams
            </button>
          </>
        )}

        {hive.status === 'revealed' && (
          <div className="text-sm text-gray-500 py-2">
            Teams revealed. Players have been notified. Shuffle window is open.
          </div>
        )}
      </div>

      {log && (
        <p className="mt-3 text-sm font-mono text-gray-600 bg-gray-50 rounded-xl px-4 py-3">{log}</p>
      )}
    </div>
  );
}
