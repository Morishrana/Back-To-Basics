import Link from "next/link";
import { Navbar } from "@/components/navbar";

export default function UpdatePasswordPage() {
  return (
    <main className="shell">
      <Navbar user={null} />
      <div className="panel" style={{ maxWidth: 640, margin: "48px auto" }}>
        <h2>Password update route disabled</h2>
        <p className="helper">
          This route was previously used for Supabase recovery links. The local Python
          backend does not use it.
        </p>
        <Link className="primaryBtn" href="/login">
          Back to login
        </Link>
      </div>
    </main>
  );
}
