import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function LivePage() {
  const supabase = await createClient();

  const { data: hives } = await supabase
    .from('hives')
    .select('id, title, status, starts_at, ends_at')
    .in('status', ['revealed', 'live', 'paused', 'reviewing'])
    .order('starts_at');

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Live control</h1>

      {(!hives || hives.length === 0) && (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <p className="text-gray-400 text-sm">No live Hives right now.</p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {(hives ?? []).map((hive) => (
          <Link key={hive.id} href={`/live/${hive.id}`}
            className="bg-white rounded-2xl border border-gray-100 p-6 hover:border-[#1C2DB4] transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">{hive.title}</p>
                <p className="text-sm text-gray-400 mt-0.5">
                  {new Date(hive.starts_at).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  {' – '}midnight
                </p>
              </div>
              <div className="flex items-center gap-3">
                {hive.status === 'live' && (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    LIVE
                  </span>
                )}
                {hive.status === 'paused' && (
                  <span className="text-xs font-semibold text-yellow-700 bg-yellow-50 px-3 py-1 rounded-full">PAUSED</span>
                )}
                {hive.status === 'reviewing' && (
                  <span className="text-xs font-semibold text-orange-700 bg-orange-50 px-3 py-1 rounded-full">REVIEWING</span>
                )}
                {hive.status === 'revealed' && (
                  <span className="text-xs font-semibold text-purple-700 bg-purple-50 px-3 py-1 rounded-full">REVEALED</span>
                )}
                <span className="text-gray-300">›</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
