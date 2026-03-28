export type Role = "admin" | "member";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  created_at: string;
};

export type Property = {
  id: string;
  name: string;
  timezone: string;
  created_at: string;
};

export type Booking = {
  id: string;
  property_id: string;
  room_id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  guest_count: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  user?: Pick<Profile, "id" | "email" | "full_name">;
};

export type Room = {
  id: string;
  property_id: string;
  name: string;
  slug: string | null;
  sleeps: number | null;
  description: string | null;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
};

export type BlackoutDate = {
  id: string;
  property_id: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  created_at: string;
};

export type BookingRule = {
  id: string;
  property_id: string;
  min_nights: number;
  max_nights: number | null;
  turnover_days: number;
  created_at: string;
  updated_at: string;
};

export type HouseRule = {
  id: string;
  property_id: string;
  content: string;
  updated_at: string;
};

export type SignupRequestStatus = "pending" | "approved" | "rejected";

export type SignupRequestRow = {
  id: string;
  email: string;
  full_name: string | null;
  message: string | null;
  status: SignupRequestStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};
