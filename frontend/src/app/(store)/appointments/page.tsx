"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import AppointmentBooking from "@/components/store/AppointmentBooking";

function WithParams() {
  const params = useSearchParams();
  return <AppointmentBooking headingLevel={1} city={params.get("city")} occasion={params.get("occasion")} />;
}

/** Stores and appointments; ?city= and ?occasion= preselect the form. */
export default function AppointmentsPage() {
  return (
    <Suspense fallback={<AppointmentBooking headingLevel={1} />}>
      <WithParams />
    </Suspense>
  );
}
