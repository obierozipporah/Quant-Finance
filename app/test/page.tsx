'use client';

import { useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

export default function TestSessionPage() {
  useEffect(() => {
    const supabase = createClientComponentClient();
    supabase.auth.getSession().then(({ data, error }) => {
      console.log("Test page session:", data?.session);
      if (error) console.error("Test page session error:", error);
    });
  }, []);

  return <div>Check the console for session info.</div>;
}