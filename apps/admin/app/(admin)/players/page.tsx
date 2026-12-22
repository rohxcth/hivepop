import { createClient } from '@/lib/supabase/server';
import { PlayerSearch } from './PlayerSearch';

export default async function PlayersPage({ searchParams }: { searchParams: { q?: string } }) {
  const supabase = await createClient();
  const q = searchParams.q ?? '';

  let query = supabase
    .from('profiles')
    .select('id, name, username, university, status, created_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (q) {
    query = query.or(`username.ilike.%${q}%,name.ilike.%${q}%`);
  }

  const { data: players } = await query;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Players</h1>

      <PlayerSearch initialQuery={q} />

      <div className="bg-white rounded-2xl border border-gray-100 mt-4 overflow-hidden">
        {(!players || players.length === 0) && (
          <p className="text-sm text-gray-400 p-6">No players found.</p>
        )}
        {(players ?? []).map((player, i) => (
          <a
            key={player.id}
            href={`/players/${player.id}`}
            className={`flex items-center justify-between px-6 py-4 hover:bg-gray-50 ${i > 0 ? 'border-t border-gray-50' : ''}`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900">{player.name}</span>
                <span className="text-sm text-gray-400">@{player.username}</span>
                {player.status !== 'active' && (
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    player.status === 'suspended' ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {player.status}
                  </span>
                )}
              </div>
              {player.university && <p className="text-xs text-gray-400 mt-0.5">{player.university}</p>}
            </div>
            <span className="text-xs text-gray-300">{new Date(player.created_at).toLocaleDateString('en-AU')}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
