import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

const STATUS_COLOR: Record<string, string> = {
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

export default async function HivesPage() {
  const supabase = await createClient();
  const { data: hives } = await supabase
    .from('hives')
    .select('*')
    .order('starts_at', { ascending: false });

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Hives</h1>
        <Link href="/hives/new" className="bg-[#1C2DB4] text-white text-sm font-semibold px-4 py-2 rounded-xl hover:opacity-90">
          + New Hive
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {(!hives || hives.length === 0) && (
          <p className="text-sm text-gray-400 p-6">No hives yet. Create the first one.</p>
        )}
        {(hives ?? []).map((hive, i) => (
          <Link
            key={hive.id}
            href={`/hives/${hive.id}`}
            className={`flex items-center gap-4 px-6 py-4 hover:bg-gray-50 ${i > 0 ? 'border-t border-gray-50' : ''}`}
          >
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <p className="font-semibold text-gray-900">{hive.title}</p>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[hive.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {hive.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {new Date(hive.starts_at).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                {' · '}{hive.start_area}
                {' · '}${(hive.price_aud_cents / 100).toFixed(0)} AUD
                {' · '}{hive.capacity} capacity
              </p>
            </div>
            <span className="text-gray-300 text-lg">›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
