import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";
import { BUSINESS } from "@/lib/config";

// The owner studio is an authenticated, client-hydrated workspace: every screen
// depends on the signed-in session, current time and live orders, so shell
// navigation is allowed to block briefly instead of prerendering an empty shell.
export const instant = false;

export const metadata: Metadata = {
  title: {
    default: BUSINESS.name,
    template: `%s · ${BUSINESS.name}`,
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
