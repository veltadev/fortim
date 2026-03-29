"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addMonths, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { buildMonthDays, getDateBlockReason, type CalendarBlock } from "@/lib/booking/calendar";
import { pt } from "@/lib/i18n/pt";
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
    <div className="space-y-5 rounded-2xl border border-border/80 bg-card p-4 shadow-sm md:p-6">
      <h3 className="text-lg font-medium tracking-tight">{roomName}</h3>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={() => setCursor((v) => addMonths(v, -1))}>
          {pt.calendarUi.previous}
        </Button>
        <h4 className="text-sm font-medium capitalize text-muted-foreground">
          {format(cursor, "MMMM yyyy", { locale: ptBR })}
        </h4>
        <Button variant="outline" size="sm" onClick={() => setCursor((v) => addMonths(v, 1))}>
          {pt.calendarUi.next}
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-2 text-xs sm:text-sm">
        {days.map((day) => {
          const iso = format(day, "yyyy-MM-dd");
          const reason = getDateBlockReason(iso, blocks);

          return (
            <div
              key={iso}
              className={`rounded border p-2 ${reason ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"}`}
              title={reason ?? pt.calendarUi.available}
            >
              <div className="font-medium">{format(day, "d")}</div>
              <div className="text-[10px] text-muted-foreground">{reason ?? pt.calendarUi.available}</div>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
        <h4 className="text-sm font-medium">{pt.calendarUi.bookThisRoom}</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>

        {startDate && getDateBlockReason(startDate, blocks) ? (
          <p className="text-xs text-destructive">
            {pt.calendarUi.startDateBlocked} {getDateBlockReason(startDate, blocks)}
          </p>
        ) : null}
        {endDate && getDateBlockReason(endDate, blocks) ? (
          <p className="text-xs text-destructive">
            {pt.calendarUi.endDateBlocked} {getDateBlockReason(endDate, blocks)}
          </p>
        ) : null}

        {startDate && endDate && available ? (
          <Link
            href={`/bookings/new?roomId=${roomId}&startDate=${startDate}&endDate=${endDate}`}
            className={buttonVariants()}
          >
            {pt.calendarUi.continueBooking}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
