import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { PlayerActions } from './PlayerActions';

export default async function PlayerDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();

  const [profileRes, ticketsRes, teamsRes, reportsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', params.id).single(),
    supabase.from('tickets').select('*, hives(title, starts_at)').eq('user_id', params.id).order('created_at', { ascending: false }),
    supabase.from('team_members').select('team_id, teams(name, hives(title))').eq('user_id', params.id),
    supabase.from('reports').select('*').eq('reporter_id', params.id).order('created_at', { ascending: false }).limit(10),
  ]);

  if (!profileRes.data) notFound();
  const profile = profileRes.data;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/players" className="text-sm text-gray-400 hover:text-gray-600">← Players</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <p className="text-xs text-gray-500 mb-3 uppercase tracking-wide">Profile</p>
          <div className="flex flex-col gap-2 text-sm">
            <Row label="Username" value={`@${profile.username}`} />
            <Row label="University" value={profile.university ?? '—'} />
            <Row label="Status" value={profile.status} />
            <Row label="Joined" value={new Date(profile.created_at).toLocaleDateString('en-AU')} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <p className="text-xs text-gray-500 mb-3 uppercase tracking-wide">Tickets</p>
          {(ticketsRes.data ?? []).length === 0 && <p className="text-sm text-gray-400">No tickets</p>}
          {(ticketsRes.data ?? []).map((t: any) => (
            <div key={t.id} className="text-sm mb-2">
              <span className="font-medium">{t.hives?.title}</span>
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
                t.status === 'paid' ? 'bg-green-50 text-green-700' :
                t.status === 'refunded' ? 'bg-gray-100 text-gray-500' :
                'bg-yellow-50 text-yellow-700'
              }`}>{t.status}</span>
            </div>
          ))}
        </div>
      </div>

      <PlayerActions profile={profile} />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}
