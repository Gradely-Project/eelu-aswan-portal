"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import StudentManagementView from "@/components/StudentManagementView";

function AdminStudentsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";
  const initialTrackId = searchParams.get("trackId") || undefined;

  return (
    <StudentManagementView
      initialStatus={initialStatus}
      initialTrackId={initialTrackId}
      backHref="/dashboard"
    />
  );
}

export default function AdminStudentsDirectoryPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-sm"
          style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-muted)" }}
        >
          Loading Student Management...
        </div>
      }
    >
      <AdminStudentsContent />
    </Suspense>
  );
}
