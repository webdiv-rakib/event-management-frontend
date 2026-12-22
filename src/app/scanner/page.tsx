import type { Metadata } from "next";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { StaffScannerClient } from "@/components/scanner/StaffScannerClient";

export const metadata: Metadata = {
  title: "QR Check-in Scanner",
  description: "Verify attendee QR passes at the venue gate.",
};

export default function ScannerPage() {
  return (
    <RoleGuard allowedRoles={["EVENT_STAFF", "ORGANIZER", "ADMIN", "SUPER_ADMIN"]}>
      <StaffScannerClient />
    </RoleGuard>
  );
}
