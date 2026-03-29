import { createBookingAction } from "@/lib/booking/actions";
import { pt } from "@/lib/i18n/pt";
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
    <form action={createBookingAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="roomId">{pt.bookingForm.room}</Label>
        <select
          id="roomId"
          name="roomId"
          required
          defaultValue={defaultRoomId ?? ""}
          className="flex h-8 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
        >
          <option value="" disabled>
            {pt.bookingForm.selectRoom}
          </option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
              {room.sleeps ? pt.bookingForm.sleepsSuffix(room.sleeps) : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startDate">{pt.bookingForm.checkIn}</Label>
          <Input id="startDate" name="startDate" type="date" required defaultValue={defaultStart} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">{pt.bookingForm.checkout}</Label>
          <Input id="endDate" name="endDate" type="date" required defaultValue={defaultEnd} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="guestCount">{pt.bookingForm.guestCount}</Label>
        <Input id="guestCount" name="guestCount" type="number" min={1} max={20} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">{pt.bookingForm.notes}</Label>
        <Textarea id="notes" name="notes" rows={3} placeholder={pt.bookingForm.notesPlaceholder} />
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button type="submit" className="w-full sm:w-auto">
          {pt.bookingForm.submit}
        </Button>
      </div>
    </form>
  );
}
