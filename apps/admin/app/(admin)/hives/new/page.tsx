'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function NewHivePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    start_area: '',
    starts_at: '',
    ends_at: '',
    price_aud_cents: '1500',
    capacity: '1000',
    team_size_target: '5',
    team_size_min: '4',
    team_size_max: '6',
    prize_percentage: '10',
    guaranteed_pool_aud_cents: '0',
    sales_close_at: '',
    reveal_at: '',
    shuffle_open_at: '',
    shuffle_close_at: '',
  });

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // Auto-fill reveal/shuffle times from starts_at
  function onStartsAtChange(val: string) {
    set('starts_at', val);
    if (!val) return;
    const starts = new Date(val);
    // Defaults: sales close noon day before, reveal 6pm day before, shuffle 6pm–8pm day before
    const dayBefore = new Date(starts);
    dayBefore.setDate(dayBefore.getDate() - 1);

    const salesClose = new Date(dayBefore);
    salesClose.setHours(12, 0, 0, 0);

    const reveal = new Date(dayBefore);
    reveal.setHours(18, 0, 0, 0);

    const shuffleOpen = new Date(dayBefore);
    shuffleOpen.setHours(18, 0, 0, 0);

    const shuffleClose = new Date(dayBefore);
    shuffleClose.setHours(20, 30, 0, 0);

    // ends at midnight (next day)
    const ends = new Date(starts);
    ends.setHours(23, 59, 0, 0);

    function fmt(d: Date) { return d.toISOString().slice(0, 16); }

    setForm((f) => ({
      ...f,
      starts_at: val,
      ends_at: fmt(ends),
      sales_close_at: fmt(salesClose),
      reveal_at: fmt(reveal),
      shuffle_open_at: fmt(shuffleOpen),
      shuffle_close_at: fmt(shuffleClose),
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const supabase = createClient();
    const { error: err } = await supabase.from('hives').insert({
      title: form.title,
      start_area: form.start_area,
      starts_at: form.starts_at,
      ends_at: form.ends_at,
      price_aud_cents: parseInt(form.price_aud_cents),
      capacity: parseInt(form.capacity),
      team_size_target: parseInt(form.team_size_target),
      team_size_min: parseInt(form.team_size_min),
      team_size_max: parseInt(form.team_size_max),
      prize_percentage: parseFloat(form.prize_percentage),
      guaranteed_pool_aud_cents: parseInt(form.guaranteed_pool_aud_cents),
      sales_close_at: form.sales_close_at,
      reveal_at: form.reveal_at,
      shuffle_open_at: form.shuffle_open_at,
      shuffle_close_at: form.shuffle_close_at,
      status: 'draft',
    });

    if (err) { setError(err.message); setSaving(false); return; }
    router.push('/hives');
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/hives" className="text-sm text-gray-400 hover:text-gray-600">← Hives</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-2xl font-bold text-gray-900">New Hive</h1>
      </div>

      <form onSubmit={save} className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col gap-5">
        <Field label="Title" required>
          <input value={form.title} onChange={e => set('title', e.target.value)} required className={inputCls} placeholder="Sydney CBD Night Race" />
        </Field>
        <Field label="Starting area" required>
          <input value={form.start_area} onChange={e => set('start_area', e.target.value)} required className={inputCls} placeholder="Circular Quay" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Starts at" required>
            <input type="datetime-local" value={form.starts_at} onChange={e => onStartsAtChange(e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Ends at" required>
            <input type="datetime-local" value={form.ends_at} onChange={e => set('ends_at', e.target.value)} required className={inputCls} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Price (AUD cents)" required>
            <input type="number" value={form.price_aud_cents} onChange={e => set('price_aud_cents', e.target.value)} required min={100} className={inputCls} />
            <p className="text-xs text-gray-400 mt-1">1500 = $15.00</p>
          </Field>
          <Field label="Capacity" required>
            <input type="number" value={form.capacity} onChange={e => set('capacity', e.target.value)} required min={10} className={inputCls} />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Team size target">
            <input type="number" value={form.team_size_target} onChange={e => set('team_size_target', e.target.value)} min={3} max={10} className={inputCls} />
          </Field>
          <Field label="Min size">
            <input type="number" value={form.team_size_min} onChange={e => set('team_size_min', e.target.value)} min={2} className={inputCls} />
          </Field>
          <Field label="Max size">
            <input type="number" value={form.team_size_max} onChange={e => set('team_size_max', e.target.value)} min={3} className={inputCls} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Prize pool %" required>
            <input type="number" value={form.prize_percentage} onChange={e => set('prize_percentage', e.target.value)} min={0} max={100} step={0.01} className={inputCls} />
          </Field>
          <Field label="Guaranteed min pool (cents)">
            <input type="number" value={form.guaranteed_pool_aud_cents} onChange={e => set('guaranteed_pool_aud_cents', e.target.value)} min={0} className={inputCls} />
          </Field>
        </div>

        <hr className="border-gray-100" />
        <p className="text-sm font-semibold text-gray-700">Timeline</p>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Sales close at">
            <input type="datetime-local" value={form.sales_close_at} onChange={e => set('sales_close_at', e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Reveal at">
            <input type="datetime-local" value={form.reveal_at} onChange={e => set('reveal_at', e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Shuffle opens">
            <input type="datetime-local" value={form.shuffle_open_at} onChange={e => set('shuffle_open_at', e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Shuffle closes">
            <input type="datetime-local" value={form.shuffle_close_at} onChange={e => set('shuffle_close_at', e.target.value)} required className={inputCls} />
          </Field>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="bg-[#1C2DB4] text-white px-6 py-2.5 rounded-xl font-semibold text-sm disabled:opacity-50">
            {saving ? 'Creating…' : 'Create Hive (draft)'}
          </button>
          <a href="/hives" className="px-6 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">
            Cancel
          </a>
        </div>
      </form>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls = 'w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1C2DB4]';
