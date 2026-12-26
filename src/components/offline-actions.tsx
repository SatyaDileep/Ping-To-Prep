"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";

export function RetryButton() {
  return (
    <Button size="lg" className="w-full rounded-2xl" onClick={() => window.location.reload()}>
      <RotateCcw className="h-4 w-4" aria-hidden />
      Try again
    </Button>
  );
}
