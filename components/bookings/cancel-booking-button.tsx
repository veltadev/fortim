"use client";

import { useFormStatus } from "react-dom";
import { cancelBookingAction } from "@/lib/booking/actions";
import { Button } from "@/components/ui/button";

function CancelSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button variant="outline" size="sm" type="submit" disabled={pending}>
      {pending ? "Cancelling…" : "Cancel booking"}
    </Button>
  );
}

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  return (
    <form
      action={cancelBookingAction}
      onSubmit={(e) => {
        if (
          !window.confirm(
            "Cancel this booking? This cannot be undone.",
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <CancelSubmitButton />
    </form>
  );
}
