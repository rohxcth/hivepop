'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function PlayerActions({ profile }: { profile: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function setStatus(status: string) {
    if (!confirm(`${status === 'suspended' ? 'Suspend' : status === 'banned' ? 'Ban' : 'Reactivate'} this player?`)) return;
    setLoading(true);
    const supabase = createClient();
    await supabase.from('profiles').update({ status }).eq('id', profile.id);
    await supabase.from('admin_log').insert({
      action: `player_${status}`,
      target_id: profile.id,
      target_type: 'profile',
      details: { name: profile.name },
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">Admin actions</h2>
      <div className="flex gap-3 flex-wrap">
        {profile.status !== 'active' && (
          <button onClick={() => setStatus('active')} disabled={loading}
            className="border border-green-200 text-green-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-50 disabled:opacity-50">
            Reactivate
          </button>
        )}
        {profile.status !== 'suspended' && (
          <button onClick={() => setStatus('suspended')} disabled={loading}
            className="border border-yellow-200 text-yellow-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-yellow-50 disabled:opacity-50">
            Suspend
          </button>
        )}
        {profile.status !== 'banned' && (
          <button onClick={() => setStatus('banned')} disabled={loading}
            className="border border-red-200 text-red-500 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-red-50 disabled:opacity-50">
            Ban
          </button>
        )}
      </div>
    </div>
  );
}
