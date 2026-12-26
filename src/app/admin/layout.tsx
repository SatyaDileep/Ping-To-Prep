import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";

// The owner studio is an authenticated, client-hydrated workspace: every screen
// depends on the signed-in session, current time and live orders, so shell
// navigation is allowed to block briefly instead of prerendering an empty shell.
export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Owner studio",
    template: "%s · Owner studio",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
