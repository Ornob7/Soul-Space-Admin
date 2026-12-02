"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";

export function useAuthGuard() {
  const { auth, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !auth.isAuthenticated) {
      router.replace("/login");
    }
  }, [auth.isAuthenticated, loading, router]);

  return { loading, isAuthenticated: auth.isAuthenticated };
}