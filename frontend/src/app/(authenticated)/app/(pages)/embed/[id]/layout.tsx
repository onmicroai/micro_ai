"use client";

import { use } from "react";
import { ToastContainer } from "react-toastify";
import AccessDenied from "@/components/access-denied";
import SkeletonLoader from "@/components/layout/loading/skeletonLoader";
import { useMicroappAccess } from "@/hooks/useMicroappAccess";

export default function EmbedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { shellLoading, isAuthorized } = useMicroappAccess(id, "embed");

  if (shellLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <SkeletonLoader />
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <>
        <ToastContainer />
        <AccessDenied variant="embed" />
      </>
    );
  }

  return (
    <>
      <ToastContainer />
      {children ? children : <div></div>}
    </>
  );
}
