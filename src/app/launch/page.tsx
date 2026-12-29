import type { Metadata } from "next";
import { LaunchForm } from "@/components/launch/launch-form";

export const metadata: Metadata = {
  title: "Preview your shop",
  description: "Tell us about your home business and generate a live clickable preview in 60 seconds.",
};

export default function LaunchPage() {
  return <LaunchForm />;
}
