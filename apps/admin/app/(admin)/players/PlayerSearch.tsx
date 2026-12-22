'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function PlayerSearch({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);

  function search(e: React.FormEvent) {
    e.preventDefault();
    router.push(q ? `/players?q=${encodeURIComponent(q)}` : '/players');
  }

  return (
    <form onSubmit={search} className="flex gap-2">
      <input
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="Search by name or username…"
        className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1C2DB4]"
      />
      <button type="submit" className="bg-[#1C2DB4] text-white px-4 py-2.5 rounded-xl text-sm font-semibold">
        Search
      </button>
    </form>
  );
}
