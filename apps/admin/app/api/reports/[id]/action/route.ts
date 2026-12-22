import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createClient();
  const formData = await req.formData();
  const status = formData.get('status') as string;

  if (!['actioned', 'dismissed', 'reviewed'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  await supabase.from('reports').update({ status }).eq('id', params.id);
  return NextResponse.redirect(new URL('/safety', req.url));
}
