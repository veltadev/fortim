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

export async function createBookingAction(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();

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

  const { data: room } = await supabase
    .from("rooms")
    .select("id,property_id,is_active")
    .eq("id", input.roomId)
    .single();

  if (!room || !room.is_active) {
    redirect(`/bookings/new?error=${encodeURIComponent(pt.booking.selectActiveRoom)}`);
  }

  const propertyId = room.property_id;

  const { data: rule } = await supabase
    .from("booking_rules")
    .select("min_nights,max_nights,turnover_days")
    .eq("property_id", propertyId)
    .single();

  if (rule) {
    const error = validateRuleConstraints({
      startDate: input.startDate,
      endDate: input.endDate,
      minNights: rule.min_nights,
      maxNights: rule.max_nights,
    });

    if (error) {
      redirect(`/bookings/new?error=${encodeURIComponent(error)}`);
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
      redirect(
        `/bookings/new?error=${encodeURIComponent(pt.booking.turnoverViolation(rule.turnover_days))}`,
      );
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
    redirect(`/bookings/new?error=${encodeURIComponent(pt.booking.blackoutOverlap)}`);
  }

  const bookingInsertPayload = {
    property_id: propertyId,
    room_id: input.roomId,
    user_id: user.id,
    start_date: input.startDate,
    end_date: input.endDate,
    notes: input.notes || null,
    guest_count: input.guestCount,
  };
  console.info("[booking.create] insert payload", bookingInsertPayload);

  const { error } = await supabase.from("bookings").insert(bookingInsertPayload);

  if (error) {
    console.error("[booking.create] insert failed", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
      payload: bookingInsertPayload,
    });
    if (error.message.toLowerCase().includes("invalid input syntax for type uuid")) {
      redirect(`/bookings/new?error=${encodeURIComponent(pt.booking.uuidSubmitError)}`);
    }
    if (error.message.includes("no_overlapping_bookings")) {
      redirect(`/bookings/new?error=${encodeURIComponent(pt.booking.overlapBooked)}`);
    }
    redirect(`/bookings/new?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/bookings");
  redirect(`/bookings?success=${encodeURIComponent(pt.flash.bookingCreated)}`);
}

const bookingIdSchema = z.string().uuid(pt.errors.invalidBooking);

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
