"use client";

import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

export function SignOutButton() {
  const router = useRouter();

  async function handleClick() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button className="ghostBtn" onClick={handleClick} type="button">
      Sign out
    </button>
  );
}
