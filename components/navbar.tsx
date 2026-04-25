"use client";

import Link from "next/link";
import { useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";

type NavbarUser = {
  email: string;
  name?: string;
  isAdmin?: boolean;
} | null;

export function Navbar({ user }: { user: NavbarUser }) {
  const [open, setOpen] = useState(false);

  return (
    <nav className="navbar">
      <Link className="brand" href="/">
        <span className="brandMark">B</span>
        <span>Back To Basics</span>
      </Link>

      <button className="menuToggle" onClick={() => setOpen((v) => !v)} type="button">
        Menu
      </button>

      <div className={`navLinks ${open ? "open" : ""}`}>
        <Link href="/" onClick={() => setOpen(false)}>
          Home
        </Link>
        <Link href="/#generate" onClick={() => setOpen(false)}>
          Generate
        </Link>
        <Link href="/#library" onClick={() => setOpen(false)}>
          Library
        </Link>
        <Link href="/login" onClick={() => setOpen(false)}>
          {user ? "Account" : "Login"}
        </Link>
        {user ? (
          <Link href="/" onClick={() => setOpen(false)}>
            Dashboard
          </Link>
        ) : null}
        {user?.isAdmin ? (
          <Link href="/admin" onClick={() => setOpen(false)}>
            Admin
          </Link>
        ) : null}
        {user ? <SignOutButton /> : null}
      </div>
    </nav>
  );
}
