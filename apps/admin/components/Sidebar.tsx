'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/', label: 'Dashboard', icon: '▤' },
  { href: '/hives', label: 'Hives', icon: '🐝' },
  { href: '/players', label: 'Players', icon: '👥' },
  { href: '/matching', label: 'Matching', icon: '⬡' },
  { href: '/live', label: 'Live control', icon: '▶' },
  { href: '/review', label: 'Review queue', icon: '📋' },
  { href: '/safety', label: 'Safety queue', icon: '🛡' },
  { href: '/challenges', label: 'Challenges', icon: '📍' },
];

export function Sidebar() {
  const path = usePathname();

  return (
    <aside className="w-56 shrink-0 bg-white border-r border-gray-100 flex flex-col h-full">
      <div className="p-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#1C2DB4] rounded-lg" />
          <span className="font-bold text-[#1C2DB4] text-lg">Hivepop</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">Admin dashboard</p>
      </div>

      <nav className="flex-1 p-3 flex flex-col gap-1">
        {NAV.map((item) => {
          const active = path === item.href || (item.href !== '/' && path.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#E8EAFB] text-[#1C2DB4]'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <p className="text-xs text-gray-400">v1.0 · Sydney, AU</p>
      </div>
    </aside>
  );
}
