import Link from "next/link";
import { buttonVariants } from "@/lib/ui/button-variants";

export type RoomCardRoom = {
  id: string;
  name: string;
  sleeps: number | null;
  description: string | null;
  photo_url: string | null;
};

export function RoomCard({ room }: { room: RoomCardRoom }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
      <div className="aspect-[4/3] bg-slate-100">
        {room.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={room.photo_url}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            No photo yet
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="text-lg font-semibold">{room.name}</h2>
        <p className="text-sm text-muted-foreground">
          Sleeps {room.sleeps ?? "—"}
        </p>
        {room.description ? (
          <p className="text-sm leading-relaxed text-foreground/90">{room.description}</p>
        ) : (
          <p className="text-sm italic text-muted-foreground">No description yet.</p>
        )}
        <div className="mt-auto pt-2">
          <Link
            href={`/bookings/new?roomId=${room.id}`}
            className={buttonVariants({ className: "w-full justify-center sm:w-auto" })}
          >
            Book this room
          </Link>
        </div>
      </div>
    </article>
  );
}
