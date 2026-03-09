"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/lib/store";

export default function Home() {
  const router = useRouter();
  const { isOnboarded } = useUserStore();

  useEffect(() => {
    // Small delay to ensure hydration or show a loading state
    if (isOnboarded) {
      router.push("/dashboard");
    } else {
      router.push("/onboarding");
    }
  }, [isOnboarded, router]);

  return (
    <div className="h-screen w-full flex items-center justify-center bg-transparent">
      <div className="w-8 h-8 border-4 border-ios-blue border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
