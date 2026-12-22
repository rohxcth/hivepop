import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function MatchingPage() {
  const supabase = await createClient();

  const { data: hives } = await supabase
    .from('hives')
    .select('id, title, status, starts_at, team_size_target, capacity')
    .in('status', ['sales_closed', 'matching', 'revealed'])
    .order('starts_at');

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Matching</h1>

      {(!hives || hives.length === 0) && (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <p className="text-gray-400 text-sm">No hives ready for matching.</p>
          <p className="text-gray-300 text-xs mt-1">Hives in sales_closed, matching, or revealed state appear here.</p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {(hives ?? []).map((hive) => (
          <Link key={hive.id} href={`/matching/${hive.id}`}
            className="bg-white rounded-2xl border border-gray-100 p-6 hover:border-[#1C2DB4] transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">{hive.title}</p>
                <p className="text-sm text-gray-400 mt-0.5">
                  {new Date(hive.starts_at).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}
                  {' · '}Target team size: {hive.team_size_target}
                  {' · '}{hive.capacity} capacity
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  hive.status === 'sales_closed' ? 'bg-yellow-50 text-yellow-700' :
                  hive.status === 'matching' ? 'bg-orange-50 text-orange-700' :
                  'bg-purple-50 text-purple-700'
                }`}>
                  {hive.status.replace('_', ' ')}
                </span>
                <span className="text-gray-300">›</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
