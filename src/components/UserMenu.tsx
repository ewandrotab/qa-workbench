'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function UserMenu() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();

      supabase.auth.getUser().then(({ data }) => {
        if (active) {
          setEmail(data.user?.email ?? null);
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) {
          setEmail(session?.user?.email ?? null);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch {
      return undefined;
    }
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!email) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-2 ring-1 ring-white/15 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
        <User className="h-4 w-4 text-blue-300 shrink-0" />
        <span className="max-w-[14rem] truncate font-medium">{email}</span>
      </div>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60 transition-colors cursor-pointer"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{signingOut ? 'Saindo...' : 'Sair'}</span>
      </button>
    </div>
  );
}
