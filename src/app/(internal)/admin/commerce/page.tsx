"use client";

import AdminProtectedWorkspace from "@/components/AdminProtectedWorkspace";
import CommerceAdminContent from "./commerce-admin-content";

export default function AdminCommercePage() {
  return <AdminProtectedWorkspace active="commerce" render={(token) => <CommerceAdminContent token={token} />} />;
}
