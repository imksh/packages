"use client";

import React, { useEffect } from "react";
import { useProgressRouter } from "../../hooks/useProgressRouter";
import { useAuthStore } from "../../store/useAuthStore";
import Loading from "../common/Loading";
const ProtectedRoute = ({ children, role }) => {
  const { user, isCheckingAuth } = useAuthStore();
  const router = useProgressRouter();
  useEffect(() => {
    if (!isCheckingAuth) {
      if (!user) {
        router.replace("/login");
      } else if (role && user.role !== role) {
        router.replace("/");
      }
    }
  }, [user, isCheckingAuth, role, router]);
  if (isCheckingAuth || !user || (role && user.role !== role))
    return <Loading />;
  return <>{children}</>;
};
export default ProtectedRoute;
