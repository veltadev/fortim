import { createBookingAction } from "@/lib/booking/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type RoomOption = {
  id: string;
  name: string;
  sleeps: number | null;
};

export function BookingForm({
  rooms,
  defaultRoomId,
  defaultStart,
  defaultEnd,
}: {
  rooms: RoomOption[];
  defaultRoomId?: string;
  defaultStart?: string;
  defaultEnd?: string;
}) {
  return (
    <form action={createBookingAction} className="space-y-4 rounded-lg border p-4">
      <div className="space-y-2">
        <Label htmlFor="roomId">Room</Label>
        <select
          id="roomId"
          name="roomId"
          required
          defaultValue={defaultRoomId ?? ""}
          className="flex h-8 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
        >
          <option value="" disabled>
            Select a room
          </option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
              {room.sleeps ? ` (sleeps ${room.sleeps})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startDate">Check-in</Label>
          <Input id="startDate" name="startDate" type="date" required defaultValue={defaultStart} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">Checkout</Label>
          <Input id="endDate" name="endDate" type="date" required defaultValue={defaultEnd} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="guestCount">Guest count (optional)</Label>
        <Input id="guestCount" name="guestCount" type="number" min={1} max={20} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" name="notes" rows={3} placeholder="Any special notes for this stay" />
      </div>

      <Button type="submit" className="w-full sm:w-auto">
        Confirm booking
      </Button>
    </form>
  );
}
