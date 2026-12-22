import { createClient } from '@/lib/supabase/server';

export default async function SafetyQueuePage() {
  const supabase = await createClient();

  const [reportsRes, removalRes] = await Promise.all([
    supabase
      .from('reports')
      .select('*, profiles!reports_reporter_id_fkey(name, username)')
      .eq('status', 'open')
      .order('created_at', { ascending: true }),
    supabase
      .from('removal_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true }),
  ]);

  const reports = reportsRes.data ?? [];
  const removals = removalRes.data ?? [];

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Safety queue</h1>
        <span className="text-sm font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
          {reports.length + removals.length} open
        </span>
      </div>

      {/* Reports */}
      <section className="mb-6">
        <h2 className="font-semibold text-gray-700 mb-3">Reports ({reports.length})</h2>
        {reports.length === 0 && <p className="text-sm text-gray-400 bg-white rounded-2xl border border-gray-100 p-6">No open reports.</p>}
        <div className="flex flex-col gap-2">
          {reports.map((r: any) => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      {r.target_type}
                    </span>
                    <span className="text-sm font-medium text-gray-900">{r.reason}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    From @{r.profiles?.username} · {new Date(r.created_at).toLocaleString('en-AU')}
                  </p>
                </div>
                <ReportActions reportId={r.id} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Removal requests */}
      <section>
        <h2 className="font-semibold text-gray-700 mb-3">Photo removal requests ({removals.length})</h2>
        {removals.length === 0 && <p className="text-sm text-gray-400 bg-white rounded-2xl border border-gray-100 p-6">No pending removal requests.</p>}
        <div className="flex flex-col gap-2">
          {removals.map((r: any) => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <p className="text-sm font-medium text-gray-900">{r.contact_details}</p>
              <p className="text-xs text-gray-400 mt-1">Submitted {new Date(r.created_at).toLocaleString('en-AU')}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ReportActions({ reportId }: { reportId: string }) {
  // Client component needed for actions — keeping inline for simplicity
  return (
    <div className="flex gap-2 text-xs">
      <form action={`/api/reports/${reportId}/action`} method="POST">
        <input type="hidden" name="status" value="actioned" />
        <button className="border border-orange-200 text-orange-700 px-3 py-1 rounded-lg font-semibold hover:bg-orange-50">
          Action
        </button>
      </form>
      <form action={`/api/reports/${reportId}/action`} method="POST">
        <input type="hidden" name="status" value="dismissed" />
        <button className="border border-gray-200 text-gray-500 px-3 py-1 rounded-lg font-semibold hover:bg-gray-50">
          Dismiss
        </button>
      </form>
    </div>
  );
}
