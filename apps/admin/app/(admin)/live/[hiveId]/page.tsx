import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { LiveControls } from './LiveControls';

export default async function LiveHivePage({ params }: { params: { hiveId: string } }) {
  const supabase = await createClient();

  const [hiveRes, teamsRes, leaderboardRes] = await Promise.all([
    supabase.from('hives').select('*').eq('id', params.hiveId).single(),
    supabase.from('teams')
      .select('id, name, status, team_members(count)')
      .eq('hive_id', params.hiveId),
    supabase.from('leaderboard')
      .select('*')
      .eq('hive_id', params.hiveId)
      .order('total_points', { ascending: false })
      .limit(10),
  ]);

  if (!hiveRes.data) notFound();
  const hive = hiveRes.data;
  const teams = teamsRes.data ?? [];
  const leaderboard = leaderboardRes.data ?? [];

  const checkedIn = teams.filter((t: any) => ['checked_in', 'active', 'finished'].includes(t.status)).length;

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/live" className="text-sm text-gray-400 hover:text-gray-600">← Live</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">{hive.title}</h1>
        {hive.status === 'live' && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            LIVE
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Teams" value={teams.length.toString()} />
        <StatCard label="Checked in" value={checkedIn.toString()} />
        <StatCard label="Status" value={hive.status.replace('_', ' ')} />
        <StatCard label="Start" value={new Date(hive.starts_at).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })} />
      </div>

      <LiveControls hive={hive} />

      {/* Top 10 leaderboard */}
      {leaderboard.length > 0 && (
        <div className="mt-6 bg-white rounded-2xl border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Top teams</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {leaderboard.map((row: any, i: number) => (
              <div key={row.team_id} className="flex items-center justify-between px-6 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold bg-gray-100 text-gray-600">
                    {i + 1}
                  </span>
                  <span className="font-medium text-gray-900 text-sm">{row.team_name}</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-400">{row.challenges_completed} challenges</span>
                  <span className="font-bold text-[#1C2DB4]">{row.total_points} pts</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-xl font-bold text-[#1C2DB4] capitalize">{value}</p>
    </div>
  );
}
