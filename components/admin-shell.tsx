"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminPanel } from "@/components/admin-panel";
import { Navbar } from "@/components/navbar";
import { apiFetch } from "@/lib/api";
import { StudyRecord } from "@/lib/types";

type ViewerUser = {
  email: string;
  name?: string;
  isAdmin?: boolean;
} | null;

export function AdminShell() {
  const [user, setUser] = useState<ViewerUser>(null);
  const [records, setRecords] = useState<StudyRecord[]>([]);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const meResponse = await apiFetch("/api/auth/me");
        const meData = (await meResponse.json()) as { user?: ViewerUser };
        const nextUser = meData.user || null;
        setUser(nextUser);

        if (nextUser?.isAdmin) {
          const recordsResponse = await apiFetch("/api/records");
          const recordsData = (await recordsResponse.json()) as { records?: StudyRecord[] };
          setRecords(recordsData.records || []);
        }
      } finally {
        setChecked(true);
      }
    })();
  }, []);

  if (!checked) {
    return (
      <main className="shell">
        <Navbar user={null} />
        <div className="panel">
          <p className="helper">Loading admin panel...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="shell">
        <Navbar user={null} />
        <div className="panel">
          <h2>Login required</h2>
          <p className="helper">Log in with the admin account to open this page.</p>
          <Link className="primaryBtn" href="/login">
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  if (!user.isAdmin) {
    return (
      <main className="shell">
        <Navbar user={user} />
        <div className="panel">
          <h2>Access denied</h2>
          <p className="helper">This page is only available for the configured admin account.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <Navbar user={user} />
      <AdminPanel records={records} email={user.email} />
    </main>
  );
}
