import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

export type ItemTypeDb = Database["public"]["Enums"]["item_type"];
export type ItemStatusDb = Database["public"]["Enums"]["item_status"];
export type ClaimStatusDb = Database["public"]["Enums"]["claim_status"];

export interface CategoryRow {
  id: string;
  name: string;
}

export interface LocationRow {
  id: string;
  name: string;
}

export interface CampusItemRecord {
  id: string;
  title: string;
  type: ItemTypeDb;
  status: ItemStatusDb;
  description: string | null;
  date_occurred: string;
  stored_at: string | null;
  reported_by: string;
  created_at: string;
  category_id: string | null;
  location_id: string | null;
  categoryName: string;
  locationName: string;
}

export interface CampusClaimRecord {
  id: string;
  item_id: string;
  claimant_id: string;
  proof_text: string;
  status: ClaimStatusDb;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
  item: {
    id: string;
    title: string;
    type: ItemTypeDb;
    status: ItemStatusDb;
    description: string | null;
    date_occurred: string;
    stored_at: string | null;
    categoryName: string;
    locationName: string;
  } | null;
  claimant: {
    id: string;
    full_name: string;
    email: string | null;
    department: string | null;
  } | null;
  handover: {
    id: string;
    claim_id: string;
    handed_by: string;
    handover_time: string;
    received_by_name: string;
    notes: string | null;
  } | null;
}

export interface CampusHandoverRecord {
  id: string;
  claim_id: string;
  handed_by: string;
  handover_time: string;
  received_by_name: string;
  notes: string | null;
  handedByName: string;
  itemTitle: string;
  itemId: string | null;
  locationName: string;
  claimantName: string;
}

export interface CampusNotificationRecord {
  id: string;
  user_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const itemStatusFilterOptions: readonly { value: "all" | ItemStatusDb; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "claimed", label: "Claimed" },
  { value: "returned", label: "Returned" },
  { value: "archived", label: "Archived" },
];

export const itemTypeFilterOptions: readonly { value: "all" | ItemTypeDb; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "lost", label: "Lost" },
  { value: "found", label: "Found" },
];

export function formatItemStatus(status: ItemStatusDb): string {
  switch (status) {
    case "open":
      return "Open";
    case "claimed":
      return "Claimed";
    case "returned":
      return "Returned";
    case "archived":
      return "Archived";
  }
}

export function formatItemType(type: ItemTypeDb): string {
  return type === "lost" ? "Lost" : "Found";
}

export function formatClaimStatus(status: ClaimStatusDb): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
  }
}

export const makeReportSchema = (today = new Date().toISOString().slice(0, 10)) =>
  z
    .object({
      title: z
        .string()
        .trim()
        .min(3, "Title must be at least 3 characters.")
        .max(100, "Keep the title under 100 characters."),
      categoryId: z.string().min(1, "Choose a category."),
      description: z
        .string()
        .trim()
        .min(10, "Add at least 10 characters to help identify it.")
        .max(500, "Keep the description under 500 characters."),
      date: z.string().min(1, "Choose the date it happened."),
      locationId: z.string().min(1, "Choose a campus location."),
      storedAt: z.string().trim().max(120, "Keep this under 120 characters.").optional(),
    })
    .superRefine((value, context) => {
      if (value.date && value.date > today) {
        context.addIssue({
          code: "custom",
          path: ["date"],
          message: "The date cannot be in the future.",
        });
      }
    });

export const claimProofSchema = z.object({
  proofText: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters proving ownership.")
    .max(600, "Keep your proof under 600 characters."),
});

export const reviewClaimSchema = z.object({
  note: z
    .string()
    .trim()
    .min(5, "Add a short review note (at least 5 characters).")
    .max(300, "Keep the note under 300 characters."),
});

export const handoverSchema = z.object({
  receivedByName: z
    .string()
    .trim()
    .min(2, "Enter the recipient's full name.")
    .max(100, "Keep the name under 100 characters."),
  notes: z.string().trim().max(400, "Keep notes under 400 characters.").optional(),
});

export function mapDatabaseError(
  error: {
    code?: string | undefined;
    message?: string | undefined;
    details?: string | undefined;
  } | null,
  fallback = "Something went wrong while saving. Please try again.",
): string {
  if (!error) return fallback;
  const code = (error.code ?? "").toUpperCase();
  const text = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();

  if (code === "23505" || text.includes("duplicate key") || text.includes("already exists")) {
    if (text.includes("claim")) {
      return "You have already submitted a claim for this item.";
    }
    if (text.includes("handover")) {
      return "A handover has already been recorded for this claim.";
    }
    if (text.includes("categor")) {
      return "That category already exists.";
    }
    if (text.includes("location")) {
      return "That location already exists.";
    }
    return "This record already exists.";
  }

  if (code === "23503" || text.includes("foreign key")) {
    return "This entry is linked to existing records and cannot be removed.";
  }

  if (
    code === "42501" ||
    text.includes("row-level security") ||
    text.includes("permission denied")
  ) {
    return "You do not have permission to perform this action.";
  }

  if (code === "23514" || text.includes("check constraint")) {
    return "One or more fields did not meet the required format.";
  }

  if (code === "PGRST116") {
    return "This record could not be updated because it no longer exists or its status changed.";
  }

  if (text.includes("already") && text.includes("claim")) {
    return "You have already submitted a claim for this item.";
  }

  return error.message || fallback;
}

export function unwrapJoinedName(
  relation: { name: string } | { name: string }[] | null | undefined,
  fallback = "Unspecified",
): string {
  if (!relation) return fallback;
  if (Array.isArray(relation)) return relation[0]?.name ?? fallback;
  return relation.name ?? fallback;
}

export function unwrapSingleRelation<T>(relation: T | T[] | null | undefined): T | null {
  if (!relation) return null;
  if (Array.isArray(relation)) return relation[0] ?? null;
  return relation;
}

export interface ChartBucket {
  key: string;
  label: string;
  count: number;
  width: number;
}

export function getWeekStartIso(dateStr: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return null;
  const weekday = (date.getUTCDay() + 6) % 7; // Monday = 0
  date.setUTCDate(date.getUTCDate() - weekday);
  return date.toISOString().slice(0, 10);
}

export function formatWeekLabel(weekStartIso: string): string {
  const parsed = new Date(`${weekStartIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return weekStartIso;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function computeWeeklyItemStats(
  items: readonly CampusItemRecord[],
  maxWeeks = 8,
): ChartBucket[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const weekKey = getWeekStartIso(item.date_occurred) ?? getWeekStartIso(item.created_at);
    if (!weekKey) continue;
    counts.set(weekKey, (counts.get(weekKey) ?? 0) + 1);
  }
  const entries = [...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-maxWeeks);
  const maxCount = Math.max(1, ...entries.map(([, count]) => count));
  return entries.map(([weekKey, count]) => ({
    key: weekKey,
    label: formatWeekLabel(weekKey),
    count,
    width: Math.max(12, Math.round((count / maxCount) * 100)),
  }));
}

export function computeCategoryItemStats(
  items: readonly CampusItemRecord[],
  categories: readonly CategoryRow[],
): ChartBucket[] {
  const counts = new Map<string, number>();
  let uncategorized = 0;
  for (const item of items) {
    if (item.category_id) {
      counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1);
    } else {
      uncategorized += 1;
    }
  }

  const rows: { key: string; label: string; count: number }[] = categories.map((cat) => ({
    key: cat.id,
    label: cat.name,
    count: counts.get(cat.id) ?? 0,
  }));

  if (uncategorized > 0) {
    rows.push({ key: "uncategorized", label: "Other", count: uncategorized });
  }

  rows.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const maxCount = Math.max(1, ...rows.map((row) => row.count));

  return rows.map((row) => ({
    key: row.key,
    label: row.label,
    count: row.count,
    width: row.count === 0 ? 4 : Math.max(12, Math.round((row.count / maxCount) * 100)),
  }));
}
