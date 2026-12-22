import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function ChallengesPage() {
  const supabase = await createClient();
  const { data: challenges } = await supabase
    .from('challenges')
    .select('*')
    .order('category')
    .order('title');

  const categories = [...new Set((challenges ?? []).map((c: any) => c.category))];

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Challenges</h1>
        <Link href="/challenges/new" className="bg-[#1C2DB4] text-white text-sm font-semibold px-4 py-2 rounded-xl hover:opacity-90">
          + New challenge
        </Link>
      </div>

      {categories.map((cat) => (
        <div key={cat} className="mb-6">
          <h2 className="font-semibold text-gray-500 text-xs uppercase tracking-wide mb-2">{cat}</h2>
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {(challenges ?? [])
              .filter((c: any) => c.category === cat)
              .map((c: any, i: number) => (
                <Link
                  key={c.id}
                  href={`/challenges/${c.id}`}
                  className={`flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 ${i > 0 ? 'border-t border-gray-50' : ''}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 text-sm">{c.title}</span>
                      {!c.active && <span className="text-xs bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full">inactive</span>}
                      {c.involves_strangers && <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">strangers</span>}
                      {c.involves_spending && <span className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">spending</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {c.target_time_minutes} min · {c.base_points} pts base
                      {c.location_name && ` · ${c.location_name}`}
                    </p>
                  </div>
                  <span className="text-gray-300">›</span>
                </Link>
              ))}
          </div>
        </div>
      ))}

      {(!challenges || challenges.length === 0) && (
        <p className="text-sm text-gray-400">No challenges yet.</p>
      )}
    </div>
  );
}
