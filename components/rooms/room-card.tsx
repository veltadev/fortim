import Link from "next/link";
import { buttonVariants } from "@/lib/ui/button-variants";
import { pt } from "@/lib/i18n/pt";
import { cn } from "@/lib/utils";

export type RoomCardRoom = {
  id: string;
  name: string;
  sleeps: number | null;
  description: string | null;
  photo_url: string | null;
};

export function RoomCard({ room }: { room: RoomCardRoom }) {
  const capacityText =
    room.sleeps != null && room.sleeps > 0
      ? pt.roomCard.capacityAtMost(room.sleeps)
      : pt.roomCard.capacityUnknown;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <div className="aspect-[4/3] bg-muted/40">
        {room.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={room.photo_url}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
            {pt.roomCard.noPhoto}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 md:p-5">
        <div>
          <h2 className="text-lg font-medium tracking-tight">{room.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{capacityText}</p>
        </div>
        {room.description ? (
          <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{room.description}</p>
        ) : (
          <p className="text-sm italic text-muted-foreground/80">{pt.roomCard.noDescription}</p>
        )}
        <div className="mt-auto pt-1">
          <Link
            href={`/bookings/new?roomId=${room.id}`}
            className={cn(buttonVariants(), "w-full justify-center sm:w-auto")}
          >
            {pt.roomCard.bookRoom}
          </Link>
        </div>
      </div>
    </article>
  );
}
