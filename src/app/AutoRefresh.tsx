"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Recharge la page toutes les 5 secondes tant qu'un agent travaille.
export function AutoRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}
