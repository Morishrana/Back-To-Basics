"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_EMAIL, ADMIN_NAME } from "@/lib/admin";
import { apiFetch } from "@/lib/api";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
      const response = await apiFetch("/api/auth/me");
        const data = (await response.json()) as { user?: { email: string } | null };
        if (data.user) {
          router.push("/");
          router.refresh();
        }
      } catch {
        // Ignore backend reachability errors here; the submit path will surface them.
      }
    })();
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (mode === "login") {
        const response = await apiFetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const data = (await response.json()) as { error?: string };
        if (!response.ok) {
          throw new Error(data.error || "Login failed.");
        }

        router.push("/");
        router.refresh();
        return;
      }

      const response = await apiFetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error || "Signup failed.");
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="panel" style={{ maxWidth: 520, margin: "48px auto" }}>
      <div className="sectionHead">
        <div>
          <h2>{mode === "login" ? "Login" : "Create account"}</h2>
          <p>Use your email to access saved notes and PYQ solutions from anywhere.</p>
          <p className="helper">Admin account: {ADMIN_NAME} | {ADMIN_EMAIL}</p>
        </div>
      </div>

      <div className="filterBar">
        <button
          className={`tag ${mode === "login" ? "active" : ""}`}
          type="button"
          onClick={() => setMode("login")}
        >
          Login
        </button>
        <button
          className={`tag ${mode === "signup" ? "active" : ""}`}
          type="button"
          onClick={() => setMode("signup")}
        >
          Signup
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {mode === "signup" ? (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
          />
        </div>

        <div className="actions">
          <button className="primaryBtn" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Create account"}
          </button>
        </div>
      </form>

      <p className="helper">Local auth is enabled for this project.</p>
      {error ? <div className="alert">{error}</div> : null}
    </div>
  );
}
