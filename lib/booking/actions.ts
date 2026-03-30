"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  bookingSchema,
  validateRuleConstraints,
  violatesTurnoverDays,
} from "@/lib/validations/booking";
import { createClient } from "@/lib/supabase/server";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { validateAndBuildBulkBookingRows } from "@/lib/booking/bulk-calendar-bookings";
import type { CalendarReservationEntry } from "@/lib/booking/calendar-selection-utils";

type BookingWriteInput = {
  roomId: string;
  startDate: string;
  endDate: string;
  guestCount: number | null;
  notes?: string;
};

async function validateAndInsertBooking(input: BookingWriteInput, userId: string) {
  const supabase = await createClient();

  const { data: room } = await supabase
    .from("rooms")
    .select("id,property_id,is_active")
    .eq("id", input.roomId)
    .single();

  if (!room || !room.is_active) {
    return pt.booking.selectActiveRoom;
  }

  const propertyId = room.property_id;

  const { data: rule } = await supabase
    .from("booking_rules")
    .select("min_nights,max_nights,turnover_days")
    .eq("property_id", propertyId)
    .single();

  if (rule) {
    const ruleError = validateRuleConstraints({
      startDate: input.startDate,
      endDate: input.endDate,
      minNights: rule.min_nights,
      maxNights: rule.max_nights,
    });

    if (ruleError) {
      return ruleError;
    }
  }

  if (rule && rule.turnover_days > 0) {
    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("start_date,end_date")
      .eq("room_id", input.roomId);

    if (
      violatesTurnoverDays({
        startDate: input.startDate,
        endDate: input.endDate,
        turnoverDays: rule.turnover_days,
        existingBookings: existingBookings ?? [],
      })
    ) {
      return pt.booking.turnoverViolation(rule.turnover_days);
    }
  }

  const { data: blockedByBlackout } = await supabase
    .from("blackout_dates")
    .select("id")
    .eq("property_id", propertyId)
    .lt("start_date", input.endDate)
    .gt("end_date", input.startDate)
    .limit(1);

  if (blockedByBlackout && blockedByBlackout.length > 0) {
    return pt.booking.blackoutOverlap;
  }

  const bookingInsertPayload = {
    property_id: propertyId,
    room_id: input.roomId,
    user_id: userId,
    start_date: input.startDate,
    end_date: input.endDate,
    notes: input.notes || null,
    guest_count: input.guestCount,
  };

  const { error } = await supabase.from("bookings").insert(bookingInsertPayload);
  if (!error) return null;

  if (error.message.toLowerCase().includes("invalid input syntax for type uuid")) {
    return pt.booking.uuidSubmitError;
  }
  if (error.message.includes("no_overlapping_bookings")) {
    return pt.booking.overlapBooked;
  }
  return error.message;
}

export async function createBookingAction(formData: FormData) {
  const user = await requireUser();

  const rawRoomId = formData.get("roomId");
  const rawStartDate = formData.get("startDate");
  const rawEndDate = formData.get("endDate");
  const rawGuestCount = formData.get("guestCount");
  const rawNotes = formData.get("notes");

  // Temporary debug logging for invalid UUID investigation.
  console.info("[booking.create] raw form values", {
    roomId: rawRoomId,
    startDate: rawStartDate,
    endDate: rawEndDate,
    guestCount: rawGuestCount,
    notes: rawNotes,
    userId: user.id,
  });

  const parsed = bookingSchema.safeParse({
    roomId: rawRoomId,
    startDate: rawStartDate,
    endDate: rawEndDate,
    guestCount: rawGuestCount,
    notes: rawNotes ?? undefined,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const field = firstIssue?.path?.[0] ? String(firstIssue.path[0]) : "booking";
    const message = `${field}: ${firstIssue?.message ?? pt.errors.invalidBookingDetails}`;
    console.error("[booking.create] zod validation failed", {
      issues: parsed.error.issues,
      rawRoomId,
      rawStartDate,
      rawEndDate,
      rawGuestCount,
      userId: user.id,
    });
    redirect(`/bookings/new?error=${encodeURIComponent(message)}`);
  }

  const input = parsed.data;
  console.info("[booking.create] parsed payload", {
    roomId: input.roomId,
    startDate: input.startDate,
    endDate: input.endDate,
    guestCount: input.guestCount,
    userId: user.id,
  });

  const error = await validateAndInsertBooking(
    {
      roomId: input.roomId,
      startDate: input.startDate,
      endDate: input.endDate,
      notes: input.notes ?? undefined,
      guestCount: input.guestCount,
    },
    user.id,
  );
  if (error) {
    redirect(`/bookings/new?error=${encodeURIComponent(error)}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/bookings");
  redirect(`/bookings?success=${encodeURIComponent(pt.flash.bookingCreated)}`);
}

const bookingIdSchema = z.string().uuid(pt.errors.invalidBooking);
const calendarBookingEntrySchema = z
  .object({
    roomId: z.string().uuid(pt.validations.roomIdUuid),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  })
  .refine((value) => value.endDate > value.startDate, {
    path: ["endDate"],
    message: pt.validations.checkoutAfterCheckin,
  });

const calendarBulkBookingsSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  entriesJson: z.string(),
});

export async function createCalendarBookingsBulkAction(formData: FormData) {
  const user = await requireUser();

  const raw = calendarBulkBookingsSchema.safeParse({
    month: formData.get("month") || undefined,
    entriesJson: formData.get("entriesJson"),
  });

  const month = raw.success ? raw.data.month : undefined;
  const monthQuery = month ? `month=${encodeURIComponent(month)}&` : "";

  if (!raw.success) {
    redirect(`/calendar?${monthQuery}error=${encodeURIComponent(pt.errors.invalidBookingDetails)}`);
  }

  let entriesParsed: unknown;
  try {
    entriesParsed = JSON.parse(raw.data.entriesJson);
  } catch {
    redirect(`/calendar?${monthQuery}error=${encodeURIComponent(pt.errors.invalidBookingDetails)}`);
  }

  const entriesList = z.array(calendarBookingEntrySchema).safeParse(entriesParsed);
  if (!entriesList.success) {
    const message = entriesList.error.issues[0]?.message ?? pt.errors.invalidBookingDetails;
    redirect(`/calendar?${monthQuery}error=${encodeURIComponent(message)}`);
  }

  const entries: CalendarReservationEntry[] = entriesList.data;

  const prepared = await validateAndBuildBulkBookingRows(user.id, entries);
  if ("error" in prepared) {
    redirect(`/calendar?${monthQuery}error=${encodeURIComponent(prepared.error)}`);
  }

  const supabase = await createClient();
  const { error: insertError } = await supabase.from("bookings").insert(prepared.rows);

  if (insertError) {
    if (insertError.message.toLowerCase().includes("invalid input syntax for type uuid")) {
      redirect(`/calendar?${monthQuery}error=${encodeURIComponent(pt.booking.uuidSubmitError)}`);
    }
    if (insertError.message.includes("no_overlapping_bookings")) {
      redirect(`/calendar?${monthQuery}error=${encodeURIComponent(pt.booking.overlapBooked)}`);
    }
    redirect(`/calendar?${monthQuery}error=${encodeURIComponent(insertError.message)}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/bookings");
  redirect(`/calendar?${monthQuery}success=${encodeURIComponent(pt.flash.bookingCreated)}`);
}

export async function cancelBookingAction(formData: FormData) {
  const user = await requireUser();
  const rawId = formData.get("bookingId");
  const parsedId = bookingIdSchema.safeParse(
    typeof rawId === "string" ? rawId : undefined,
  );

  if (!parsedId.success) {
    redirect(`/bookings?error=${encodeURIComponent(parsedId.error.issues[0]?.message ?? pt.errors.invalidBooking)}`);
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("bookings")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .gt("start_date", today)
    .select("id");

  if (error) {
    redirect(`/bookings?error=${encodeURIComponent(error.message)}`);
  }

  if (!data?.length) {
    redirect(`/bookings?error=${encodeURIComponent(pt.errors.bookingCancelFailed)}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/bookings");
  revalidatePath("/calendar");
  redirect(`/bookings?success=${encodeURIComponent(pt.flash.bookingCancelled)}`);
}
