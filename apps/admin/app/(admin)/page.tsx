import { createClient } from '@/lib/supabase/server';

export default async function DashboardPage() {
  const supabase = await createClient();

  const [hivesRes, playersRes, ticketsRes] = await Promise.all([
    supabase.from('hives').select('id, title, status, starts_at').order('starts_at', { ascending: false }).limit(5),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('tickets').select('id', { count: 'exact', head: true }).eq('status', 'paid'),
  ]);

  const hives = hivesRes.data ?? [];
  const playerCount = playersRes.count ?? 0;
  const ticketCount = ticketsRes.count ?? 0;

  const statusColor: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-600',
    announced: 'bg-blue-50 text-blue-700',
    on_sale: 'bg-green-50 text-green-700',
    sales_closed: 'bg-yellow-50 text-yellow-700',
    matching: 'bg-orange-50 text-orange-700',
    revealed: 'bg-purple-50 text-purple-700',
    live: 'bg-red-50 text-red-700',
    finished: 'bg-gray-50 text-gray-500',
    cancelled: 'bg-red-50 text-red-400',
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Total players" value={playerCount.toLocaleString()} />
        <StatCard label="Paid tickets (next Hive)" value={ticketCount.toLocaleString()} />
        <StatCard label="Upcoming Hives" value={hives.filter(h => !['finished','cancelled'].includes(h.status)).length.toString()} />
      </div>

      {/* Recent hives */}
      <div className="bg-white rounded-2xl border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Hives</h2>
          <a href="/hives/new" className="text-sm font-semibold text-[#1C2DB4] hover:underline">+ New Hive</a>
        </div>
        <div className="divide-y divide-gray-50">
          {hives.length === 0 && (
            <p className="text-sm text-gray-400 p-6">No hives yet.</p>
          )}
          {hives.map((hive) => (
            <a key={hive.id} href={`/hives/${hive.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
              <div>
                <p className="font-medium text-gray-900">{hive.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(hive.starts_at).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[hive.status] ?? 'bg-gray-100 text-gray-600'}`}>
                {hive.status.replace('_', ' ')}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-3xl font-bold text-[#1C2DB4]">{value}</p>
    </div>
  );
}
