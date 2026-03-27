"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addMonths, format } from "date-fns";
import { buildMonthDays, getDateBlockReason, type CalendarBlock } from "@/lib/booking/calendar";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/lib/ui/button-variants";
import { Input } from "@/components/ui/input";

export function MonthCalendar({
  blocks,
  roomId,
  roomName,
}: {
  blocks: CalendarBlock[];
  roomId: string;
  roomName: string;
}) {
  const [cursor, setCursor] = useState(new Date());
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const days = useMemo(() => buildMonthDays(cursor), [cursor]);
  const available =
    startDate && endDate ? !getDateBlockReason(startDate, blocks) && !getDateBlockReason(endDate, blocks) : false;

  return (
    <div className="space-y-4 rounded-lg border bg-white p-4">
      <h3 className="text-lg font-semibold">{roomName}</h3>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => setCursor((v) => addMonths(v, -1))}>Previous</Button>
        <h4 className="font-medium">{format(cursor, "MMMM yyyy")}</h4>
        <Button variant="outline" onClick={() => setCursor((v) => addMonths(v, 1))}>Next</Button>
      </div>

      <div className="grid grid-cols-7 gap-2 text-xs sm:text-sm">
        {days.map((day) => {
          const iso = format(day, "yyyy-MM-dd");
          const reason = getDateBlockReason(iso, blocks);

          return (
            <div
              key={iso}
              className={`rounded border p-2 ${reason ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"}`}
              title={reason ?? "Available"}
            >
              <div className="font-medium">{format(day, "d")}</div>
              <div className="text-[10px] text-muted-foreground">{reason ?? "Available"}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border p-4 space-y-3">
        <h4 className="font-medium">Book this room</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>

        {startDate && getDateBlockReason(startDate, blocks) ? (
          <p className="text-sm text-rose-600">Start date unavailable: {getDateBlockReason(startDate, blocks)}</p>
        ) : null}
        {endDate && getDateBlockReason(endDate, blocks) ? (
          <p className="text-sm text-rose-600">End date unavailable: {getDateBlockReason(endDate, blocks)}</p>
        ) : null}

        {startDate && endDate && available ? (
          <Link
            href={`/bookings/new?roomId=${roomId}&startDate=${startDate}&endDate=${endDate}`}
            className={buttonVariants()}
          >
            Continue to booking
          </Link>
        ) : null}
      </div>
    </div>
  );
}
