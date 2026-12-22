'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function LiveControls({ hive }: { hive: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function updateStatus(status: string, confirmMsg?: string) {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setLoading(true);
    const supabase = createClient();
    await supabase.from('hives').update({ status }).eq('id', hive.id);
    await supabase.from('admin_log').insert({
      action: `hive_${status}`,
      target_id: hive.id,
      target_type: 'hive',
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">Controls</h2>
      <div className="flex gap-3 flex-wrap">
        {hive.status === 'revealed' && (
          <button onClick={() => updateStatus('live', 'Start the Hive? All team clocks will begin.')}
            disabled={loading}
            className="bg-red-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90">
            Start Hive
          </button>
        )}
        {hive.status === 'live' && (
          <>
            <button onClick={() => updateStatus('paused', 'Pause the Hive? This will freeze all team clocks.')}
              disabled={loading}
              className="bg-yellow-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90">
              Pause
            </button>
            <button onClick={() => updateStatus('reviewing', 'End the Hive? Teams will stop receiving new challenges.')}
              disabled={loading}
              className="border border-red-200 text-red-500 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:bg-red-50">
              End Hive
            </button>
          </>
        )}
        {hive.status === 'paused' && (
          <button onClick={() => updateStatus('live')}
            disabled={loading}
            className="bg-green-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90">
            Resume
          </button>
        )}
        {hive.status === 'reviewing' && (
          <button onClick={() => updateStatus('finished', 'Mark as finished and publish the leaderboard?')}
            disabled={loading}
            className="bg-[#1C2DB4] text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90">
            Finalise results
          </button>
        )}
      </div>
    </div>
  );
}
