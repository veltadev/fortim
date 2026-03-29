"use client";

import { useFormStatus } from "react-dom";
import { cancelBookingAction } from "@/lib/booking/actions";
import { pt } from "@/lib/i18n/pt";
import { Button } from "@/components/ui/button";

function CancelSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button variant="outline" size="sm" type="submit" disabled={pending}>
      {pending ? pt.cancelBooking.pending : pt.cancelBooking.button}
    </Button>
  );
}

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  return (
    <form
      action={cancelBookingAction}
      onSubmit={(e) => {
        if (!window.confirm(pt.cancelBooking.confirm)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <CancelSubmitButton />
    </form>
  );
}
