import { supabase } from "@/integrations/supabase/client";
import {
  unwrapJoinedName,
  unwrapSingleRelation,
  type BrowseSortOption,
  type CampusClaimRecord,
  type CampusHandoverRecord,
  type CampusItemRecord,
  type ClaimStatusDb,
  type ItemStatusDb,
  type ItemTypeDb,
} from "@/lib/campusfind-data";

export interface ItemQueryFilters {
  search?: string;
  type?: "all" | ItemTypeDb;
  categoryId?: string;
  locationId?: string;
  status?: "all" | ItemStatusDb;
  dateRange?: "any" | "week" | "month";
  sort?: BrowseSortOption;
  reportedBy?: string;
  limit?: number;
}

function mapRawItem(row: {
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
  category?: { name: string } | { name: string }[] | null;
  location?: { name: string } | { name: string }[] | null;
}): CampusItemRecord {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    status: row.status,
    description: row.description,
    date_occurred: row.date_occurred,
    stored_at: row.stored_at,
    reported_by: row.reported_by,
    created_at: row.created_at,
    category_id: row.category_id,
    location_id: row.location_id,
    categoryName: unwrapJoinedName(row.category, "Other"),
    locationName: unwrapJoinedName(row.location, "Campus"),
  };
}

export async function fetchItems(filters: ItemQueryFilters = {}): Promise<CampusItemRecord[]> {
  let query = supabase
    .from("items")
    .select(
      "id, title, type, status, description, date_occurred, stored_at, reported_by, created_at, category_id, location_id, category:categories(name), location:locations(name)",
    );

  if (filters.sort === "oldest") {
    query = query
      .order("date_occurred", { ascending: true })
      .order("created_at", { ascending: true });
  } else if (filters.sort === "title_asc") {
    query = query.order("title", { ascending: true }).order("created_at", { ascending: false });
  } else {
    query = query
      .order("date_occurred", { ascending: false })
      .order("created_at", { ascending: false });
  }

  if (filters.type && filters.type !== "all") {
    query = query.eq("type", filters.type);
  }
  if (filters.categoryId && filters.categoryId !== "all") {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters.locationId && filters.locationId !== "all") {
    query = query.eq("location_id", filters.locationId);
  }
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.reportedBy) {
    query = query.eq("reported_by", filters.reportedBy);
  }
  if (filters.dateRange === "week" || filters.dateRange === "month") {
    const days = filters.dateRange === "week" ? 7 : 30;
    const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    query = query.gte("date_occurred", cutoff);
  }
  if (filters.search) {
    const safe = filters.search.replace(/[,()]/g, " ").trim();
    if (safe) {
      query = query.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
    }
  }
  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []).map(mapRawItem);
  if (filters.sort === "title_asc") {
    return [...rows].sort((a, b) =>
      a.title.localeCompare(b.title, undefined, { sensitivity: "base" }),
    );
  }
  return rows;
}

export async function fetchItemById(itemId: string): Promise<CampusItemRecord | null> {
  const { data, error } = await supabase
    .from("items")
    .select(
      "id, title, type, status, description, date_occurred, stored_at, reported_by, created_at, category_id, location_id, category:categories(name), location:locations(name)",
    )
    .eq("id", itemId)
    .maybeSingle();

  if (error) throw error;
  return data ? mapRawItem(data) : null;
}

export async function fetchUserClaimForItem(
  itemId: string,
  claimantId: string,
): Promise<{ id: string; status: ClaimStatusDb; proof_text: string; created_at: string } | null> {
  const { data, error } = await supabase
    .from("claims")
    .select("id, status, proof_text, created_at")
    .eq("item_id", itemId)
    .eq("claimant_id", claimantId)
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
}

export async function fetchClaimsForUser(claimantId: string): Promise<CampusClaimRecord[]> {
  const { data, error } = await supabase
    .from("claims")
    .select(
      "id, item_id, claimant_id, proof_text, status, reviewed_by, reviewed_at, review_note, created_at, item:items(id, title, type, status, description, date_occurred, stored_at, category:categories(name), location:locations(name)), handover:handovers(id, claim_id, handed_by, handover_time, received_by_name, notes)",
    )
    .eq("claimant_id", claimantId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const rawItem = unwrapSingleRelation(row.item);
    const rawHandover = unwrapSingleRelation(row.handover);
    return {
      id: row.id,
      item_id: row.item_id,
      claimant_id: row.claimant_id,
      proof_text: row.proof_text,
      status: row.status,
      reviewed_by: row.reviewed_by,
      reviewed_at: row.reviewed_at,
      review_note: row.review_note,
      created_at: row.created_at,
      item: rawItem
        ? {
            id: rawItem.id,
            title: rawItem.title,
            type: rawItem.type,
            status: rawItem.status,
            description: rawItem.description,
            date_occurred: rawItem.date_occurred,
            stored_at: rawItem.stored_at,
            categoryName: unwrapJoinedName(rawItem.category, "Other"),
            locationName: unwrapJoinedName(rawItem.location, "Campus"),
          }
        : null,
      claimant: null,
      handover: rawHandover ?? null,
    };
  });
}

export async function fetchAllClaimsForVerifier(): Promise<CampusClaimRecord[]> {
  const { data, error } = await supabase
    .from("claims")
    .select(
      "id, item_id, claimant_id, proof_text, status, reviewed_by, reviewed_at, review_note, created_at, item:items(id, title, type, status, description, date_occurred, stored_at, category:categories(name), location:locations(name)), claimant:profiles!claims_claimant_id_fkey(id, full_name, email, department), handover:handovers(id, claim_id, handed_by, handover_time, received_by_name, notes)",
    )
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const rawItem = unwrapSingleRelation(row.item);
    const rawClaimant = unwrapSingleRelation(row.claimant);
    const rawHandover = unwrapSingleRelation(row.handover);
    return {
      id: row.id,
      item_id: row.item_id,
      claimant_id: row.claimant_id,
      proof_text: row.proof_text,
      status: row.status,
      reviewed_by: row.reviewed_by,
      reviewed_at: row.reviewed_at,
      review_note: row.review_note,
      created_at: row.created_at,
      item: rawItem
        ? {
            id: rawItem.id,
            title: rawItem.title,
            type: rawItem.type,
            status: rawItem.status,
            description: rawItem.description,
            date_occurred: rawItem.date_occurred,
            stored_at: rawItem.stored_at,
            categoryName: unwrapJoinedName(rawItem.category, "Other"),
            locationName: unwrapJoinedName(rawItem.location, "Campus"),
          }
        : null,
      claimant: rawClaimant ?? null,
      handover: rawHandover ?? null,
    };
  });
}

export async function fetchHandoversForVerifier(): Promise<CampusHandoverRecord[]> {
  const { data, error } = await supabase
    .from("handovers")
    .select(
      "id, claim_id, handed_by, handover_time, received_by_name, notes, handler:profiles!handovers_handed_by_fkey(full_name), claim:claims(id, item:items(id, title, location:locations(name)), claimant:profiles!claims_claimant_id_fkey(full_name))",
    )
    .order("handover_time", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const handler = unwrapSingleRelation(row.handler);
    const claim = unwrapSingleRelation(row.claim);
    const item = claim ? unwrapSingleRelation(claim.item) : null;
    const claimant = claim ? unwrapSingleRelation(claim.claimant) : null;
    return {
      id: row.id,
      claim_id: row.claim_id,
      handed_by: row.handed_by,
      handover_time: row.handover_time,
      received_by_name: row.received_by_name,
      notes: row.notes,
      handedByName: handler?.full_name ?? "Verifier",
      itemTitle: item?.title ?? "Campus item",
      itemId: item?.id ?? null,
      locationName: item ? unwrapJoinedName(item.location, "Campus") : "Campus",
      claimantName: claimant?.full_name ?? "Claimant",
    };
  });
}
