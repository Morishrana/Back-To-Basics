import Link from "next/link";
import { Navbar } from "@/components/navbar";

export default function ForgotPasswordPage() {
  return (
    <main className="shell">
      <Navbar user={null} />
      <div className="panel" style={{ maxWidth: 640, margin: "48px auto" }}>
        <h2>Password reset not enabled</h2>
        <p className="helper">
          The local Python backend currently supports direct signup and login only.
          If you need password reset, I can add it next.
        </p>
        <Link className="primaryBtn" href="/login">
          Back to login
        </Link>
      </div>
    </main>
  );
}
