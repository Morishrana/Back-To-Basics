import { AuthForm } from "@/components/auth-form";
import { Navbar } from "@/components/navbar";

export default function LoginPage() {
  return (
    <main className="shell">
      <Navbar user={null} />
      <AuthForm />
    </main>
  );
}
