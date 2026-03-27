import { cancelBookingAction } from "@/lib/booking/actions";
import { Button } from "@/components/ui/button";

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  return (
    <form action={cancelBookingAction}>
      <input type="hidden" name="bookingId" value={bookingId} />
      <Button variant="outline" size="sm" type="submit">
        Cancel
      </Button>
    </form>
  );
}
