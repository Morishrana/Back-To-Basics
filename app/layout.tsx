import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Back To Basics",
  description: "AI-powered exam preparation for the final two-day sprint."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="page-wrapper">
          {children}
        </div>
        <footer className="footer">
          <div className="footer-content">
            <div className="brand">
              <span className="brandMark">B</span>
              <span>Back To Basics</span>
            </div>
            <p className="footer-text">© {new Date().getFullYear()} Back To Basics. All rights reserved.</p>
            <p className="footer-subtext">Designed for your final two-day sprint.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
