"use client";

import { useEffect, useState } from "react";
import { HomePage } from "@/components/home-page";
import { Navbar } from "@/components/navbar";
import { apiFetch } from "@/lib/api";

type ViewerUser = {
  email: string;
  name?: string;
  isAdmin?: boolean;
} | null;

export function AppShell() {
  const [user, setUser] = useState<ViewerUser>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const response = await apiFetch("/api/auth/me");
        const data = (await response.json()) as { user?: ViewerUser };
        setUser(data.user || null);
      } finally {
        setChecked(true);
      }
    })();
  }, []);

  return (
    <main className="shell">
      <Navbar user={user} />
      <HomePage authEnabled={checked} user={user} />
    </main>
  );
}
