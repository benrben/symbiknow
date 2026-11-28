import { Brain } from "lucide-react";

/** The neutral mark shown where an app has not given its own logo. */
export function BrandMark({ size = 24, className }: { size?: number; className?: string }) {
  return <Brain size={size} className={className} aria-hidden="true" />;
}
