import { createClient, createServiceClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { HiveActions } from './HiveActions';
import { AnnouncementForm } from './AnnouncementForm';

const STATUS_NEXT: Record<string, string | null> = {
  draft: 'announced',
  announced: 'on_sale',
  on_sale: 'sales_closed',
  sales_closed: 'matching',
  matching: 'revealed',
  revealed: 'live',
  live: 'reviewing',
  reviewing: 'finished',
  finished: null,
  paused: null,
  cancelled: null,
};

export default async function HiveDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();

  const [hiveRes, ticketRes, teamsRes] = await Promise.all([
    supabase.from('hives').select('*').eq('id', params.id).single(),
    supabase.from('hive_spot_counts').select('paid_count').eq('hive_id', params.id).maybeSingle(),
    supabase.from('teams').select('id, name, status').eq('hive_id', params.id),
  ]);

  if (!hiveRes.data) notFound();

  const hive = hiveRes.data;
  const paidCount = ticketRes.data?.paid_count ?? 0;
  const teams = teamsRes.data ?? [];
  const prizePool = Math.floor((hive.prize_percentage / 100) * paidCount * hive.price_aud_cents / 100);

  const statusColor: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-600',
    announced: 'bg-blue-50 text-blue-700',
    on_sale: 'bg-green-50 text-green-700',
    sales_closed: 'bg-yellow-50 text-yellow-700',
    matching: 'bg-orange-50 text-orange-700',
    revealed: 'bg-purple-50 text-purple-700',
    live: 'bg-red-50 text-red-700',
    paused: 'bg-yellow-50 text-yellow-700',
    reviewing: 'bg-orange-50 text-orange-700',
    finished: 'bg-gray-50 text-gray-500',
    cancelled: 'bg-red-50 text-red-400',
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/hives" className="text-sm text-gray-400 hover:text-gray-600">← Hives</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">{hive.title}</h1>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[hive.status] ?? 'bg-gray-100 text-gray-600'}`}>
          {hive.status.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Paid tickets" value={paidCount.toString()} sub={`of ${hive.capacity}`} />
        <StatCard label="Live prize pool" value={`$${prizePool}`} sub={`${hive.prize_percentage}% of sales`} />
        <StatCard label="Teams formed" value={teams.length.toString()} />
      </div>

      {/* Event details */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-4">
        <h2 className="font-semibold text-gray-900 mb-4">Event details</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <Detail label="Start" value={new Date(hive.starts_at).toLocaleString('en-AU')} />
          <Detail label="End" value={new Date(hive.ends_at).toLocaleString('en-AU')} />
          <Detail label="Starting area" value={hive.start_area} />
          <Detail label="Ticket price" value={`$${(hive.price_aud_cents / 100).toFixed(2)} AUD`} />
          <Detail label="Sales close" value={new Date(hive.sales_close_at).toLocaleString('en-AU')} />
          <Detail label="Reveal at" value={new Date(hive.reveal_at).toLocaleString('en-AU')} />
          <Detail label="Shuffle open" value={new Date(hive.shuffle_open_at).toLocaleString('en-AU')} />
          <Detail label="Shuffle close" value={new Date(hive.shuffle_close_at).toLocaleString('en-AU')} />
          <Detail label="Team sizes" value={`${hive.team_size_min}–${hive.team_size_max} (target ${hive.team_size_target})`} />
          <Detail label="Prize guarantee" value={hive.guaranteed_pool_aud_cents > 0 ? `$${(hive.guaranteed_pool_aud_cents / 100).toFixed(0)}` : 'None'} />
        </div>
      </div>

      {/* Actions */}
      <HiveActions hive={hive} paidCount={paidCount} />

      {/* Announcement */}
      {paidCount > 0 && <AnnouncementForm hiveId={hive.id} ticketCount={paidCount} />}

      {/* Teams list (shown after matching) */}
      {teams.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 mt-4">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Teams ({teams.length})</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {teams.map((team) => (
              <div key={team.id} className="flex items-center justify-between px-6 py-3">
                <span className="text-sm font-medium text-gray-900">{team.name}</span>
                <span className="text-xs text-gray-400">{team.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-3xl font-bold text-[#1C2DB4]">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-gray-500">{label}: </span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}
