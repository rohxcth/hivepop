'use client';
import { useState } from 'react';

export function AnnouncementForm({ hiveId, ticketCount }: { hiveId: string; ticketCount: number }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function send() {
    if (!title.trim() || !body.trim()) return;
    setLoading(true);
    setResult(null);

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-announcement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({ hive_id: hiveId, title: title.trim(), body: body.trim() }),
      }
    );

    setLoading(false);

    if (res.ok) {
      const { sent } = await res.json();
      setResult(`Sent to ${sent} ticket holder${sent !== 1 ? 's' : ''}.`);
      setTitle('');
      setBody('');
    } else {
      const text = await res.text();
      setResult(`Error: ${text}`);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 mt-4">
      <h2 className="font-semibold text-gray-900 mb-1">Send announcement</h2>
      <p className="text-sm text-gray-500 mb-4">
        Push notification to all {ticketCount} paid ticket holder{ticketCount !== 1 ? 's' : ''}.
      </p>

      <div className="flex flex-col gap-3">
        <input
          type="text"
          placeholder="Title (e.g. See you tonight!)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C2DB4]/30"
        />
        <textarea
          placeholder="Message body (e.g. Wear something orange tonight — it'll help you spot your team!)"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={240}
          rows={3}
          className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 resize-none focus:outline-none focus:ring-2 focus:ring-[#1C2DB4]/30"
        />

        <div className="flex items-center gap-4">
          <button
            onClick={send}
            disabled={loading || !title.trim() || !body.trim()}
            className="bg-[#1C2DB4] text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90"
          >
            {loading ? 'Sending…' : 'Send push notification'}
          </button>
          {result && (
            <span className={`text-sm ${result.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>
              {result}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
