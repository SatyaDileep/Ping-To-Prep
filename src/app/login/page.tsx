import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginView } from "@/components/shop/login-view";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-cream" />}>
      <LoginView />
    </Suspense>
  );
}
