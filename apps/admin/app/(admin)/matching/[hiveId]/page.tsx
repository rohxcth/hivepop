import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { MatchingControls } from './MatchingControls';

export default async function MatchingHivePage({ params }: { params: { hiveId: string } }) {
  const supabase = await createClient();

  const [hiveRes, teamsRes, ticketsRes] = await Promise.all([
    supabase.from('hives').select('*').eq('id', params.hiveId).single(),
    supabase.from('teams')
      .select('id, name, status, team_members(user_id, profiles(name, username, photo_url))')
      .eq('hive_id', params.hiveId),
    supabase.from('tickets')
      .select('user_id, gender_preference, profiles(name, username)')
      .eq('hive_id', params.hiveId)
      .eq('status', 'paid'),
  ]);

  if (!hiveRes.data) notFound();
  const hive = hiveRes.data;
  const teams = teamsRes.data ?? [];
  const tickets = ticketsRes.data ?? [];

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/matching" className="text-sm text-gray-400 hover:text-gray-600">← Matching</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">{hive.title}</h1>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Paid players</p>
          <p className="text-3xl font-bold text-[#1C2DB4]">{tickets.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Teams formed</p>
          <p className="text-3xl font-bold text-[#1C2DB4]">{teams.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Status</p>
          <p className="text-xl font-bold text-gray-900 capitalize">{hive.status.replace('_', ' ')}</p>
        </div>
      </div>

      <MatchingControls hive={hive} teamsCount={teams.length} ticketsCount={tickets.length} />

      {/* Teams list */}
      {teams.length > 0 && (
        <div className="mt-6">
          <h2 className="font-semibold text-gray-700 mb-3">Teams ({teams.length})</h2>
          <div className="grid grid-cols-2 gap-3">
            {teams.map((team: any) => (
              <div key={team.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                <p className="font-semibold text-gray-900 text-sm mb-2">{team.name}</p>
                <div className="flex flex-col gap-1">
                  {(team.team_members ?? []).map((m: any) => (
                    <div key={m.user_id} className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#E8EAFB] flex items-center justify-center text-xs font-bold text-[#1C2DB4]">
                        {m.profiles?.name?.[0] ?? '?'}
                      </div>
                      <span className="text-xs text-gray-600">{m.profiles?.name}</span>
                      <span className="text-xs text-gray-300">@{m.profiles?.username}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
