import Link from "next/link";
import LogoutButton from "./logout-button";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-neutral-950">
      <header className="border-b border-neutral-800 bg-neutral-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <nav className="flex items-center gap-4 text-sm font-medium text-neutral-300">
            <Link href="/dashboard" className="hover:text-neutral-50">
              QR Codes
            </Link>
            <Link href="/qr/new" className="hover:text-neutral-50">
              New QR
            </Link>
            <Link href="/compare" className="hover:text-neutral-50">
              Compare
            </Link>
          </nav>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
