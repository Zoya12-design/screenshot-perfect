import { useNavigate } from "@tanstack/react-router";
import {
  Archive,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ClipboardCheck,
  Clock3,
  HandHeart,
  Loader2,
  MapPin,
  PackageSearch,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  TrendingUp,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth } from "@/components/auth-context";
import { useCampusFind } from "@/components/campusfind-context";
import {
  CardListSkeleton,
  Container,
  EmptyState,
  FormField,
  KindPill,
  Modal,
  PaginationBar,
  PhotoPlaceholder,
  SectionTitle,
  StatCard,
  StatusPill,
  TableSkeleton,
  formatDate,
  formatDateTime,
  inputClass,
} from "@/components/campusfind-ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatRoleLabel, resolvePrimaryRole, type AppRole } from "@/lib/auth-helpers";
import {
  computeCategoryItemStats,
  computeWeeklyItemStats,
  handoverSchema,
  itemStatusFilterOptions,
  mapDatabaseError,
  paginateItems,
  reviewClaimSchema,
  sortClaimsByDate,
  sortReportsByDate,
  type CampusClaimRecord,
  type CampusHandoverRecord,
  type CampusItemRecord,
  type ClaimStatusDb,
  type DateSortOption,
  type ItemStatusDb,
  type UserSortOption,
} from "@/lib/campusfind-data";
import {
  fetchAllClaimsForVerifier,
  fetchHandoversForVerifier,
  fetchItems,
} from "@/lib/campusfind-queries";
import { cn } from "@/lib/utils";

export type VerifierSection = "queue" | "review" | "handovers";
export type AdminTab = "Overview" | "Users" | "Catalog" | "Flagged";

export function VerifierDashboard({ section }: { section?: VerifierSection | undefined }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [claims, setClaims] = useState<CampusClaimRecord[]>([]);
  const [handovers, setHandovers] = useState<CampusHandoverRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [handoverClaim, setHandoverClaim] = useState<CampusClaimRecord | null>(null);
  const [receivedByName, setReceivedByName] = useState("");
  const [handoverNotes, setHandoverNotes] = useState("");
  const [handoverErrors, setHandoverErrors] = useState<Record<string, string>>({});
  const [submittingHandover, setSubmittingHandover] = useState(false);

  const [queueStatus, setQueueStatus] = useState<"all" | ClaimStatusDb>("pending");
  const [queueSearch, setQueueSearch] = useState("");
  const [queueSort, setQueueSort] = useState<DateSortOption>("oldest");
  const [queuePage, setQueuePage] = useState(1);
  const [handoverPage, setHandoverPage] = useState(1);

  const verifierDisconnectedRef = useRef(false);

  const loadVerifierData = useCallback(async (silent = false) => {
    if (!silent) setLoadingData(true);
    try {
      const [claimsData, handoversData] = await Promise.all([
        fetchAllClaimsForVerifier(),
        fetchHandoversForVerifier(),
      ]);
      setClaims(claimsData);
      setHandovers(handoversData);
    } catch (error) {
      if (!silent) {
        toast.error("Could not load verifier queue", {
          description: mapDatabaseError(error as { code?: string; message?: string }),
        });
      }
    } finally {
      if (!silent) setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    verifierDisconnectedRef.current = false;
    void loadVerifierData();

    const channel = supabase
      .channel("campusfind-verifier-queue")
      .on("postgres_changes", { event: "*", schema: "public", table: "claims" }, () => {
        void loadVerifierData(true);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "handovers" }, () => {
        void loadVerifierData(true);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "items" }, () => {
        void loadVerifierData(true);
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          verifierDisconnectedRef.current = true;
        } else if (status === "SUBSCRIBED" && verifierDisconnectedRef.current) {
          verifierDisconnectedRef.current = false;
          void loadVerifierData(true);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadVerifierData]);

  const pendingClaims = useMemo(
    () => claims.filter((claim) => claim.status === "pending"),
    [claims],
  );
  const approvedAwaitingHandover = useMemo(
    () => claims.filter((claim) => claim.status === "approved" && !claim.handover),
    [claims],
  );
  const reviewedCount = useMemo(
    () => claims.filter((claim) => claim.status !== "pending").length,
    [claims],
  );

  const filteredQueueClaims = useMemo(() => {
    const query = queueSearch.trim().toLowerCase();
    const matched = claims.filter((claim) => {
      if (queueStatus !== "all" && claim.status !== queueStatus) return false;
      if (query) {
        const itemTitle = (claim.item?.title ?? "").toLowerCase();
        const claimantName = (claim.claimant?.full_name ?? "").toLowerCase();
        if (!itemTitle.includes(query) && !claimantName.includes(query)) return false;
      }
      return true;
    });
    return sortClaimsByDate(matched, queueSort);
  }, [claims, queueSearch, queueSort, queueStatus]);

  const queuePagination = useMemo(
    () => paginateItems(filteredQueueClaims, queuePage, 10),
    [filteredQueueClaims, queuePage],
  );

  const handoverPagination = useMemo(
    () => paginateItems(handovers, handoverPage, 10),
    [handovers, handoverPage],
  );

  const hasQueueFilters =
    queueStatus !== "pending" || queueSearch.trim() !== "" || queueSort !== "oldest";

  function clearQueueFilters() {
    setQueueStatus("pending");
    setQueueSearch("");
    setQueueSort("oldest");
    setQueuePage(1);
  }

  useEffect(() => {
    if (section === "review") {
      setSelectedId((current) => {
        if (current && claims.some((c) => c.id === current)) return current;
        const nextPending = pendingClaims[0] ?? claims[0];
        return nextPending?.id ?? "";
      });
    } else if (section === "queue" || section === "handovers") {
      setSelectedId("");
    }
  }, [section, claims, pendingClaims]);

  const selected = claims.find((claim) => claim.id === selectedId);
  const inReviewMode = Boolean(selected) || section === "review";

  async function completeReview(status: "approved" | "rejected") {
    const parsed = reviewClaimSchema.safeParse({ note });
    if (!parsed.success) {
      setNoteError(parsed.error.issues[0]?.message ?? "Add a short review note.");
      return;
    }
    if (!selected || !user || submittingReview) return;

    setSubmittingReview(true);
    try {
      const { error } = await supabase
        .from("claims")
        .update({
          status,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_note: parsed.data.note,
        })
        .eq("id", selected.id)
        .eq("status", "pending");

      if (error) {
        toast.error("Could not update claim", {
          description: mapDatabaseError(error),
        });
        return;
      }

      toast.success(status === "approved" ? "Claim approved" : "Claim rejected", {
        description:
          status === "approved"
            ? "Ready for handover in the Handover Log."
            : "The claimant has been updated.",
      });
      setSelectedId("");
      setNote("");
      setNoteError("");
      await loadVerifierData();
      if (section === "review") {
        void navigate({ to: "/verifier-dashboard", search: { section: "queue" } });
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  function openHandoverModal(claim: CampusClaimRecord) {
    setHandoverClaim(claim);
    setReceivedByName(claim.claimant?.full_name ?? "");
    setHandoverNotes("");
    setHandoverErrors({});
  }

  async function submitHandover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!handoverClaim || !user || submittingHandover) return;

    const parsed = handoverSchema.safeParse({
      receivedByName,
      notes: handoverNotes,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string") next[key] = issue.message;
      });
      setHandoverErrors(next);
      return;
    }

    setSubmittingHandover(true);
    try {
      const { error } = await supabase.from("handovers").insert({
        claim_id: handoverClaim.id,
        handed_by: user.id,
        received_by_name: parsed.data.receivedByName,
        notes: parsed.data.notes || null,
      });

      if (error) {
        toast.error("Could not record handover", {
          description: mapDatabaseError(error),
        });
        return;
      }

      toast.success("Handover recorded", {
        description: `${handoverClaim.item?.title ?? "Item"} marked as handed over.`,
      });
      setHandoverClaim(null);
      await loadVerifierData();
    } finally {
      setSubmittingHandover(false);
    }
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Campus team"
        title={
          inReviewMode
            ? "Review claim"
            : section === "handovers"
              ? "Handover log"
              : "Verifier dashboard"
        }
        description={
          inReviewMode && selected
            ? `Checking a claim for ${selected.item?.title ?? "this item"}.`
            : section === "handovers"
              ? "Record pickups for approved claims and review completed handovers."
              : "Review ownership details and keep handoffs moving safely."
        }
        action={
          inReviewMode || section === "handovers" ? (
            <Button
              variant="outline"
              onClick={() => {
                setSelectedId("");
                void navigate({ to: "/verifier-dashboard", search: { section: "queue" } });
              }}
            >
              <ArrowLeft size={16} />
              Back to queue
            </Button>
          ) : undefined
        }
      />

      {loadingData ? (
        <div className="space-y-8" aria-busy="true" aria-label="Loading verifier workspace">
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, idx) => (
              <div key={idx} className="rounded-lg border border-border bg-card p-5 shadow-soft">
                <div className="h-4 w-28 animate-pulse rounded bg-muted" />
                <div className="mt-3 h-8 w-16 animate-pulse rounded bg-muted" />
                <div className="mt-3 h-3 w-40 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
          {section === "handovers" ? (
            <CardListSkeleton count={4} />
          ) : (
            <TableSkeleton rows={5} columns={5} />
          )}
        </div>
      ) : !inReviewMode ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              icon={ClipboardCheck}
              label="Pending claims"
              value={pendingClaims.length}
              note="Proof details ready to review"
              tone="coral"
            />
            <StatCard
              icon={BadgeCheck}
              label="Reviewed claims"
              value={reviewedCount}
              note={`${approvedAwaitingHandover.length} awaiting handover`}
              tone="blue"
            />
            <StatCard
              icon={HandHeart}
              label="Handovers complete"
              value={handovers.length}
              note="Recorded across campus desks"
              tone="green"
            />
          </div>

          {section !== "handovers" && (
            <section className="mt-9">
              <SectionTitle
                title="Claims queue"
                description="Filter by claim status, search by item or claimant, and verify ownership proof."
              />

              <div className="mb-4 rounded-lg border border-border bg-card p-4 shadow-soft">
                <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
                  <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
                    <Search size={16} className="text-muted-foreground" />
                    <span className="sr-only">Search claims by item title or claimant name</span>
                    <input
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                      value={queueSearch}
                      onChange={(event) => {
                        setQueueSearch(event.target.value.slice(0, 80));
                        setQueuePage(1);
                      }}
                      maxLength={80}
                      placeholder="Search by item title or claimant name..."
                    />
                    {queueSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setQueueSearch("");
                          setQueuePage(1);
                        }}
                        className="text-muted-foreground hover:text-foreground"
                        aria-label="Clear claim search"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </label>

                  <select
                    aria-label="Filter claims by status"
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                    value={queueStatus}
                    onChange={(event) => {
                      setQueueStatus(event.target.value as "all" | ClaimStatusDb);
                      setQueuePage(1);
                    }}
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="all">All statuses</option>
                  </select>

                  <select
                    aria-label="Sort claims"
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                    value={queueSort}
                    onChange={(event) => {
                      setQueueSort(event.target.value as DateSortOption);
                      setQueuePage(1);
                    }}
                  >
                    <option value="oldest">Oldest first</option>
                    <option value="newest">Newest first</option>
                  </select>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <p className="font-medium text-muted-foreground">
                    <strong className="text-foreground">{filteredQueueClaims.length}</strong>{" "}
                    {filteredQueueClaims.length === 1 ? "claim" : "claims"} shown
                    {claims.length !== filteredQueueClaims.length && ` of ${claims.length} total`}
                  </p>
                  {hasQueueFilters && (
                    <Button type="button" variant="ghost" size="sm" onClick={clearQueueFilters}>
                      <X size={14} />
                      Clear filters
                    </Button>
                  )}
                </div>
              </div>

              {queuePagination.pageItems.length ? (
                <>
                  <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-soft">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-muted text-xs text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Item</th>
                          <th className="px-4 py-3 font-semibold">Claimant</th>
                          <th className="px-4 py-3 font-semibold">Submitted</th>
                          <th className="px-4 py-3 font-semibold">Status</th>
                          <th className="px-4 py-3" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {queuePagination.pageItems.map((claim) => (
                          <tr key={claim.id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold">{claim.item?.title ?? "Campus item"}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {claim.item?.categoryName} · {claim.item?.locationName}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {claim.claimant?.full_name ?? "Claimant"}
                              </p>
                              {claim.claimant?.email && (
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {claim.claimant.email}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {formatDateTime(claim.created_at)}
                            </td>
                            <td className="px-4 py-3">
                              <StatusPill status={claim.status} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedId(claim.id);
                                  setNote("");
                                  setNoteError("");
                                }}
                              >
                                {claim.status === "pending" ? "Review" : "View"}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    currentPage={queuePagination.currentPage}
                    totalItems={filteredQueueClaims.length}
                    pageSize={10}
                    onPageChange={setQueuePage}
                    itemLabel="claims"
                  />
                </>
              ) : claims.length === 0 ? (
                <EmptyState
                  title="No claims submitted yet"
                  text="When students submit ownership proof on a campus item, it will appear here for verification."
                />
              ) : hasQueueFilters ? (
                <EmptyState
                  title="No matching claims"
                  text="Try adjusting your search or status filter, or reset filters to see pending claims."
                  action={
                    <Button variant="outline" onClick={clearQueueFilters}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  title="No pending claims"
                  text="All submitted claims have been reviewed. Switch to All statuses to inspect past decisions or open the Handover Log."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setQueueStatus("all");
                          setQueuePage(1);
                        }}
                      >
                        View all claims
                      </Button>
                      <Button
                        onClick={() =>
                          void navigate({
                            to: "/verifier-dashboard",
                            search: { section: "handovers" },
                          })
                        }
                      >
                        Open Handover Log
                      </Button>
                    </div>
                  }
                />
              )}
            </section>
          )}

          {section !== "queue" && (
            <>
              <section className="mt-9">
                <SectionTitle
                  title="Ready for handover"
                  description="Approved claims waiting for physical pickup confirmation."
                />
                {approvedAwaitingHandover.length ? (
                  <div className="divide-y divide-border rounded-lg border border-border bg-card shadow-soft">
                    {approvedAwaitingHandover.map((claim) => (
                      <div
                        key={claim.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold">{claim.item?.title ?? "Campus item"}</p>
                            <StatusPill status={claim.status} />
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Claimant: {claim.claimant?.full_name ?? "Claimant"}
                            {claim.item?.locationName ? ` · ${claim.item.locationName}` : ""}
                            {claim.review_note ? ` · Note: "${claim.review_note}"` : ""}
                          </p>
                        </div>
                        <Button size="sm" onClick={() => openHandoverModal(claim)}>
                          <HandHeart size={15} />
                          Record handover
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="Nothing waiting for pickup"
                    text="Approve a pending claim in the Claims Queue to schedule a desk handover."
                    action={
                      section === "handovers" ? (
                        <Button
                          variant="outline"
                          onClick={() =>
                            void navigate({
                              to: "/verifier-dashboard",
                              search: { section: "queue" },
                            })
                          }
                        >
                          Go to Claims Queue
                        </Button>
                      ) : undefined
                    }
                  />
                )}
              </section>

              <section className="mt-9">
                <SectionTitle
                  title="Completed handovers"
                  description="Verified pickups recorded in the handover log."
                />
                {handovers.length ? (
                  <>
                    <div className="rounded-lg border border-border bg-card shadow-soft">
                      {handoverPagination.pageItems.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4 last:border-0"
                        >
                          <div>
                            <p className="font-semibold">{entry.itemTitle}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Received by{" "}
                              <strong className="text-foreground">{entry.received_by_name}</strong>{" "}
                              · Handed by {entry.handedByName} ·{" "}
                              {formatDateTime(entry.handover_time)}
                            </p>
                            {entry.notes && (
                              <p className="mt-1.5 text-xs text-muted-foreground">
                                Notes: {entry.notes}
                              </p>
                            )}
                          </div>
                          <StatusPill status="handed_over" />
                        </div>
                      ))}
                    </div>
                    <PaginationBar
                      currentPage={handoverPagination.currentPage}
                      totalItems={handovers.length}
                      pageSize={10}
                      onPageChange={setHandoverPage}
                      itemLabel="handovers"
                    />
                  </>
                ) : (
                  <EmptyState
                    title="No completed handovers yet"
                    text="Recorded pickups for approved claims will appear in this log."
                  />
                )}
              </section>
            </>
          )}
        </>
      ) : !selected ? (
        <EmptyState
          title="No claims to review"
          text="When a student submits a claim, it will appear here for verification."
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-soft">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Select claim to review
            </span>
            <select
              aria-label="Select claim to review"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              value={selected.id}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setNote("");
                setNoteError("");
              }}
            >
              {claims.map((claim) => (
                <option key={claim.id} value={claim.id}>
                  {claim.item?.title ?? "Item"} — {claim.claimant?.full_name ?? "Claimant"} (
                  {claim.status})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-md bg-secondary text-primary">
                  <PackageSearch size={17} />
                </span>
                <h2 className="font-display font-bold">Item on record</h2>
              </div>
              {selected.item ? (
                <>
                  <PhotoPlaceholder categoryName={selected.item.categoryName} />
                  <div className="mt-4">
                    <div className="flex flex-wrap gap-2">
                      <KindPill kind={selected.item.type} />
                      <StatusPill status={selected.item.status} />
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold">{selected.item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {selected.item.description || "No description provided."}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} />
                        {selected.item.locationName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={14} />
                        {formatDate(selected.item.date_occurred)}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Item details unavailable.</p>
              )}
            </div>
            <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-md bg-campus-blue/10 text-campus-blue">
                    <UserRound size={17} />
                  </span>
                  <h2 className="font-display font-bold">Claimant&apos;s proof</h2>
                </div>
                <StatusPill status={selected.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                Submitted by{" "}
                <strong className="text-foreground">
                  {selected.claimant?.full_name ?? "Claimant"}
                </strong>
                {selected.claimant?.email ? ` (${selected.claimant.email})` : ""} ·{" "}
                {formatDateTime(selected.created_at)}
              </p>
              <blockquote className="mt-4 rounded-md bg-muted p-4 text-sm leading-6 text-foreground">
                “{selected.proof_text}”
              </blockquote>

              {selected.status === "pending" ? (
                <>
                  <div className="mt-5 space-y-1.5">
                    <label className="text-sm font-semibold">Review note</label>
                    <textarea
                      className={inputClass}
                      rows={4}
                      value={note}
                      onChange={(event) => {
                        setNote(event.target.value.slice(0, 300));
                        setNoteError("");
                      }}
                      maxLength={300}
                      disabled={submittingReview}
                      placeholder="Record what you verified or explain your decision."
                    />
                    {noteError && (
                      <p className="text-xs font-medium text-destructive" role="alert">
                        {noteError}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button
                      className="flex-1"
                      disabled={submittingReview}
                      onClick={() => void completeReview("approved")}
                    >
                      {submittingReview ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Check size={16} />
                      )}
                      Approve claim
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      disabled={submittingReview}
                      onClick={() => void completeReview("rejected")}
                    >
                      <XCircle size={16} />
                      Reject claim
                    </Button>
                  </div>
                </>
              ) : (
                <div className="mt-5 rounded-md border border-border bg-secondary/40 p-4 text-sm">
                  <p className="font-semibold text-foreground">Already reviewed</p>
                  {selected.review_note && (
                    <p className="mt-1 text-muted-foreground">Note: {selected.review_note}</p>
                  )}
                  {selected.status === "approved" && !selected.handover && (
                    <Button size="sm" className="mt-3" onClick={() => openHandoverModal(selected)}>
                      <HandHeart size={15} />
                      Record handover
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {handoverClaim && (
        <Modal title="Record item handover" onClose={() => setHandoverClaim(null)}>
          <form className="space-y-4" onSubmit={submitHandover} noValidate>
            <p className="text-sm leading-6 text-muted-foreground">
              Confirm physical handover for{" "}
              <strong className="text-foreground">
                {handoverClaim.item?.title ?? "this item"}
              </strong>{" "}
              claimed by {handoverClaim.claimant?.full_name ?? "the claimant"}.
            </p>
            <FormField label="Received by (full name)" error={handoverErrors["receivedByName"]}>
              <input
                className={inputClass}
                value={receivedByName}
                onChange={(event) => {
                  setReceivedByName(event.target.value.slice(0, 100));
                  setHandoverErrors((prev) => ({ ...prev, receivedByName: "" }));
                }}
                placeholder="Name of person picking up the item"
                maxLength={100}
                disabled={submittingHandover}
              />
            </FormField>
            <FormField label="Handover notes (optional)" error={handoverErrors["notes"]}>
              <textarea
                className={inputClass}
                rows={3}
                value={handoverNotes}
                onChange={(event) => setHandoverNotes(event.target.value.slice(0, 400))}
                placeholder="ID checked, desk location, or pickup remarks..."
                maxLength={400}
                disabled={submittingHandover}
              />
            </FormField>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={submittingHandover}
                onClick={() => setHandoverClaim(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingHandover}>
                {submittingHandover ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    Confirm handover
                  </>
                )}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </Container>
  );
}

export function AdminDashboard({ initialTab }: { initialTab?: AdminTab | undefined }) {
  const { categories, locations, refreshCatalog } = useCampusFind();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>(initialTab ?? "Overview");
  const [items, setItems] = useState<CampusItemRecord[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [newCategory, setNewCategory] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [reportSearch, setReportSearch] = useState("");
  const [reportStatus, setReportStatus] = useState<"all" | ItemStatusDb>("all");
  const [reportSort, setReportSort] = useState<DateSortOption>("newest");
  const [reportPage, setReportPage] = useState(1);

  const adminDisconnectedRef = useRef(false);

  const loadAdminItems = useCallback(async (silent = false) => {
    if (!silent) setLoadingItems(true);
    try {
      const data = await fetchItems();
      setItems(data);
    } catch (error) {
      if (!silent) {
        toast.error("Could not load items", {
          description: mapDatabaseError(error as { code?: string; message?: string }),
        });
      }
    } finally {
      if (!silent) setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    adminDisconnectedRef.current = false;
    void loadAdminItems();

    const channel = supabase
      .channel("campusfind-admin-items")
      .on("postgres_changes", { event: "*", schema: "public", table: "items" }, () => {
        void loadAdminItems(true);
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          adminDisconnectedRef.current = true;
        } else if (status === "SUBSCRIBED" && adminDisconnectedRef.current) {
          adminDisconnectedRef.current = false;
          void loadAdminItems(true);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadAdminItems]);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  function selectTab(value: AdminTab) {
    setTab(value);
    void navigate({ to: "/admin-dashboard", search: { tab: value } });
  }

  const returned = items.filter((item) => item.status === "returned").length;
  const activeCount = items.filter(
    (item) => item.status === "open" || item.status === "claimed",
  ).length;
  const returnRate = items.length ? Math.round((returned / items.length) * 100) : 0;

  const weeklyStats = useMemo(() => computeWeeklyItemStats(items, 8), [items]);
  const categoryStats = useMemo(
    () => computeCategoryItemStats(items, categories),
    [items, categories],
  );

  const filteredReports = useMemo(() => {
    const query = reportSearch.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (reportStatus !== "all" && item.status !== reportStatus) return false;
      if (query) {
        const hay = `${item.title} ${item.categoryName} ${item.locationName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
    return sortReportsByDate(matched, reportSort);
  }, [items, reportSearch, reportSort, reportStatus]);

  const reportPagination = useMemo(
    () => paginateItems(filteredReports, reportPage, 10),
    [filteredReports, reportPage],
  );

  const hasReportFilters =
    reportSearch.trim() !== "" || reportStatus !== "all" || reportSort !== "newest";

  function clearReportFilters() {
    setReportSearch("");
    setReportStatus("all");
    setReportSort("newest");
    setReportPage(1);
  }

  async function addCatalogEntry(kind: "category" | "location") {
    if (savingCatalog) return;
    const rawValue = kind === "category" ? newCategory.trim() : newLocation.trim();
    const parsed = z
      .string()
      .trim()
      .min(2, "Use at least 2 characters.")
      .max(40, "Keep it under 40 characters.")
      .safeParse(rawValue);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check this entry.");
      return;
    }

    const existing = kind === "category" ? categories : locations;
    if (existing.some((entry) => entry.name.toLowerCase() === parsed.data.toLowerCase())) {
      toast.error("That entry already exists.");
      return;
    }

    setSavingCatalog(true);
    try {
      const table = kind === "category" ? "categories" : "locations";
      const { error } = await supabase.from(table).insert({ name: parsed.data });
      if (error) {
        toast.error(`Could not add ${kind}`, {
          description: mapDatabaseError(error),
        });
        return;
      }
      if (kind === "category") setNewCategory("");
      else setNewLocation("");
      await refreshCatalog();
      toast.success(`${kind === "category" ? "Category" : "Location"} added`);
    } finally {
      setSavingCatalog(false);
    }
  }

  async function renameCatalogEntry(
    kind: "category" | "location",
    id: string,
    nextName: string,
  ): Promise<boolean> {
    if (savingCatalog) return false;
    const parsed = z
      .string()
      .trim()
      .min(2, "Use at least 2 characters.")
      .max(40, "Keep it under 40 characters.")
      .safeParse(nextName);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check this name.");
      return false;
    }

    const existing = kind === "category" ? categories : locations;
    if (
      existing.some(
        (entry) => entry.id !== id && entry.name.toLowerCase() === parsed.data.toLowerCase(),
      )
    ) {
      toast.error(`Another ${kind} already uses that name.`);
      return false;
    }

    setSavingCatalog(true);
    try {
      const table = kind === "category" ? "categories" : "locations";
      const { error } = await supabase.from(table).update({ name: parsed.data }).eq("id", id);
      if (error) {
        toast.error(`Could not rename ${kind}`, {
          description: mapDatabaseError(error),
        });
        return false;
      }
      await Promise.all([refreshCatalog(), loadAdminItems(true)]);
      toast.success(`${kind === "category" ? "Category" : "Location"} renamed`);
      return true;
    } finally {
      setSavingCatalog(false);
    }
  }

  async function removeCatalogEntry(kind: "category" | "location", id: string) {
    if (savingCatalog) return;
    setSavingCatalog(true);
    try {
      const table = kind === "category" ? "categories" : "locations";
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) {
        toast.error(`Could not remove ${kind}`, {
          description: mapDatabaseError(error),
        });
        return;
      }
      await Promise.all([refreshCatalog(), loadAdminItems(true)]);
      toast.success("Entry removed");
    } finally {
      setSavingCatalog(false);
    }
  }

  async function updateItemModeration(item: CampusItemRecord, nextStatus: "archived" | "open") {
    if (updatingItemId) return;
    setUpdatingItemId(item.id);
    try {
      const { error } = await supabase
        .from("items")
        .update({ status: nextStatus })
        .eq("id", item.id);
      if (error) {
        toast.error("Could not update item status", {
          description: mapDatabaseError(error),
        });
        return;
      }
      toast.success(nextStatus === "archived" ? "Item archived" : "Item restored to open");
      await loadAdminItems();
    } finally {
      setUpdatingItemId(null);
    }
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Campus operations"
        title="Admin dashboard"
        description="A live view of reports, returns, users, and catalog configuration."
        action={
          <span className="inline-flex items-center gap-2 rounded-full bg-campus-found-soft px-3 py-1.5 text-xs font-bold text-campus-found">
            <span className="size-2 rounded-full bg-campus-found" />
            Admin view
          </span>
        }
      />
      <div
        className="mb-6 flex flex-wrap gap-1 rounded-md bg-muted p-1"
        role="tablist"
        aria-label="Admin sections"
      >
        {(["Overview", "Users", "Catalog", "Flagged"] as const).map((value) => (
          <Button
            key={value}
            role="tab"
            aria-selected={tab === value}
            variant={tab === value ? "secondary" : "ghost"}
            size="sm"
            onClick={() => selectTab(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {tab === "Overview" && (
        <>
          {loadingItems ? (
            <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard overview">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }, (_, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-card p-5 shadow-soft"
                  >
                    <div className="h-4 w-28 animate-pulse rounded bg-muted" />
                    <div className="mt-3 h-8 w-16 animate-pulse rounded bg-muted" />
                    <div className="mt-3 h-3 w-36 animate-pulse rounded bg-muted" />
                  </div>
                ))}
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                {Array.from({ length: 2 }, (_, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-card p-5 shadow-soft"
                  >
                    <div className="h-5 w-40 animate-pulse rounded bg-muted" />
                    <div className="mt-2 h-3 w-52 animate-pulse rounded bg-muted" />
                    <div className="mt-5 space-y-3">
                      {Array.from({ length: 4 }, (__, rowIdx) => (
                        <div key={rowIdx} className="h-3 w-full animate-pulse rounded bg-muted" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <TableSkeleton rows={5} columns={4} />
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={Tag}
                  label="Items reported"
                  value={items.length}
                  note="All campus reports"
                  tone="blue"
                />
                <StatCard
                  icon={HandHeart}
                  label="Returned to owners"
                  value={returned}
                  note="Completed handoffs"
                  tone="green"
                />
                <StatCard
                  icon={Clock3}
                  label="Active reports"
                  value={activeCount}
                  note="Open or claimed"
                  tone="coral"
                />
                <StatCard
                  icon={TrendingUp}
                  label="Return rate"
                  value={`${returnRate}%`}
                  note="Of all reported items"
                  tone="teal"
                />
              </div>
              <div className="mt-8 grid gap-5 lg:grid-cols-2">
                <ChartPanel title="Items per week" subtitle="Reported items grouped by week">
                  {weeklyStats.length ? (
                    weeklyStats.map((row, index) => (
                      <div key={row.key} className="flex items-center gap-3 text-xs">
                        <span className="w-16 shrink-0 text-muted-foreground">{row.label}</span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              index % 2 ? "bg-campus-blue" : "bg-primary",
                            )}
                            style={{ width: `${row.width}%` }}
                          />
                        </div>
                        <span className="w-7 text-right font-semibold">{row.count}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">No reports recorded yet.</p>
                  )}
                </ChartPanel>
                <ChartPanel title="Items per category" subtitle="Current reports by category">
                  {categoryStats.length ? (
                    categoryStats.map((entry, index) => (
                      <div key={entry.key} className="flex items-center gap-3 text-xs">
                        <span className="w-28 shrink-0 truncate text-muted-foreground">
                          {entry.label}
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              [
                                "bg-primary",
                                "bg-campus-blue",
                                "bg-campus-coral",
                                "bg-campus-yellow",
                                "bg-campus-found",
                                "bg-campus-teal",
                                "bg-campus-lost",
                              ][index % 7],
                            )}
                            style={{ width: `${entry.width}%` }}
                          />
                        </div>
                        <span className="w-7 text-right font-semibold">{entry.count}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">No categories configured yet.</p>
                  )}
                </ChartPanel>
              </div>
              <section className="mt-8">
                <SectionTitle title="Recent activity" />
                {items.length ? (
                  <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-soft">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="bg-muted text-xs text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3">Item</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Location</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {items.slice(0, 5).map((item) => (
                          <tr key={item.id}>
                            <td className="px-4 py-3 font-semibold">{item.title}</td>
                            <td className="px-4 py-3">
                              <KindPill kind={item.type} />
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{item.locationName}</td>
                            <td className="px-4 py-3">
                              <StatusPill status={item.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    title="No reports yet"
                    text="Campus lost and found reports will appear here as soon as users submit them."
                  />
                )}
              </section>
            </>
          )}
        </>
      )}
      {tab === "Users" && <UsersPanel />}
      {tab === "Catalog" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <CatalogPanel
            title="Manage categories"
            entries={categories}
            value={newCategory}
            onValue={setNewCategory}
            disabled={savingCatalog}
            onAdd={() => void addCatalogEntry("category")}
            onRename={(id, name) => renameCatalogEntry("category", id, name)}
            onRemove={(id) => void removeCatalogEntry("category", id)}
          />
          <CatalogPanel
            title="Manage locations"
            entries={locations}
            value={newLocation}
            onValue={setNewLocation}
            disabled={savingCatalog}
            onAdd={() => void addCatalogEntry("location")}
            onRename={(id, name) => renameCatalogEntry("location", id, name)}
            onRemove={(id) => void removeCatalogEntry("location", id)}
          />
        </div>
      )}
      {tab === "Flagged" && (
        <section>
          <SectionTitle
            title="Manage reports"
            description="Archive resolved or duplicate listings, or restore archived reports."
          />
          <div className="mb-4 rounded-lg border border-border bg-card p-4 shadow-soft">
            <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
              <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
                <Search size={16} className="text-muted-foreground" />
                <span className="sr-only">Search reports</span>
                <input
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                  value={reportSearch}
                  onChange={(event) => {
                    setReportSearch(event.target.value.slice(0, 80));
                    setReportPage(1);
                  }}
                  maxLength={80}
                  placeholder="Search reports by title, category, or location..."
                />
                {reportSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportSearch("");
                      setReportPage(1);
                    }}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Clear report search"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>

              <select
                aria-label="Filter reports by status"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                value={reportStatus}
                onChange={(event) => {
                  setReportStatus(event.target.value as "all" | ItemStatusDb);
                  setReportPage(1);
                }}
              >
                {itemStatusFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort reports"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                value={reportSort}
                onChange={(event) => {
                  setReportSort(event.target.value as DateSortOption);
                  setReportPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
              <p className="font-medium text-muted-foreground">
                <strong className="text-foreground">{filteredReports.length}</strong>{" "}
                {filteredReports.length === 1 ? "report" : "reports"} shown
                {items.length !== filteredReports.length && ` of ${items.length} total`}
              </p>
              {hasReportFilters && (
                <Button type="button" variant="ghost" size="sm" onClick={clearReportFilters}>
                  <X size={14} />
                  Clear filters
                </Button>
              )}
            </div>
          </div>

          {loadingItems ? (
            <CardListSkeleton count={5} />
          ) : reportPagination.pageItems.length ? (
            <>
              <div className="space-y-3">
                {reportPagination.pageItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{item.title}</p>
                        <KindPill kind={item.type} />
                        <StatusPill status={item.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.categoryName} · {item.locationName} · {formatDate(item.date_occurred)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {item.status !== "archived" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={updatingItemId === item.id}
                          onClick={() => void updateItemModeration(item, "archived")}
                        >
                          <Archive size={14} />
                          Archive
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={updatingItemId === item.id}
                          onClick={() => void updateItemModeration(item, "open")}
                        >
                          <RotateCcw size={14} />
                          Restore to open
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <PaginationBar
                currentPage={reportPagination.currentPage}
                totalItems={filteredReports.length}
                pageSize={10}
                onPageChange={setReportPage}
                itemLabel="reports"
              />
            </>
          ) : items.length === 0 ? (
            <EmptyState
              title="No reports yet"
              text="Reported lost and found listings will appear here for moderation."
            />
          ) : (
            <EmptyState
              title="No matching reports"
              text="Try clearing your search or status filter to view all campus reports."
              action={
                <Button variant="outline" onClick={clearReportFilters}>
                  Clear filters
                </Button>
              }
            />
          )}
        </section>
      )}
    </Container>
  );
}

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <ChartNoAxesCombined size={19} className="text-primary" />
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  department: string;
  roles: AppRole[];
  createdAt: string;
  createdAtIso: string;
}

function UsersPanel() {
  const { user: currentUser, refreshUserData } = useAuth();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AppRole | "unassigned">("all");
  const [sortBy, setSortBy] = useState<UserSortOption>("newest");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, AppRole | "">>({});
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingUsers(true);
      try {
        const [profilesRes, rolesRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, email, department, created_at")
            .order("created_at", { ascending: false }),
          supabase.from("user_roles").select("user_id, role"),
        ]);

        if (profilesRes.error) {
          if (!silent) {
            toast.error("Could not load users", {
              description: mapDatabaseError(profilesRes.error),
            });
          }
          return;
        }

        const roleMap = new Map<string, AppRole[]>();
        if (!rolesRes.error && rolesRes.data) {
          for (const entry of rolesRes.data) {
            const list = roleMap.get(entry.user_id) ?? [];
            list.push(entry.role);
            roleMap.set(entry.user_id, list);
          }
        }

        const nextUsers = (profilesRes.data ?? []).map((row) => ({
          id: row.id,
          fullName: row.full_name,
          email: row.email ?? "",
          department: row.department ?? "—",
          roles: roleMap.get(row.id) ?? [],
          createdAt: row.created_at.slice(0, 10),
          createdAtIso: row.created_at,
        }));

        setUsers(nextUsers);
        setDraftRoles((prev) => {
          const next: Record<string, AppRole | ""> = {};
          for (const entry of nextUsers) {
            const currentRole = resolvePrimaryRole(entry.roles) ?? "";
            const pendingDraft = prev[entry.id];
            next[entry.id] = pendingDraft && savingUserId === entry.id ? pendingDraft : currentRole;
          }
          return next;
        });
      } finally {
        if (!silent) setLoadingUsers(false);
      }
    },
    [savingUserId],
  );

  useEffect(() => {
    void loadUsers();
    const channel = supabase
      .channel("campusfind-admin-users")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        void loadUsers(true);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "user_roles" }, () => {
        void loadUsers(true);
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadUsers]);

  async function saveUserRole(entry: AdminUserRow) {
    if (savingUserId) return;
    const nextRole = draftRoles[entry.id];
    if (!nextRole) {
      toast.error("Choose a role before saving.");
      return;
    }
    if (entry.id === currentUser?.id && nextRole !== "admin") {
      toast.error("You cannot remove your own admin role.");
      return;
    }

    setSavingUserId(entry.id);
    try {
      if (!entry.roles.includes(nextRole)) {
        const { error: insertError } = await supabase
          .from("user_roles")
          .insert({ user_id: entry.id, role: nextRole });
        if (insertError) {
          toast.error("Could not assign role", {
            description: mapDatabaseError(insertError),
          });
          return;
        }
      }

      const rolesToRemove = entry.roles.filter((role) => role !== nextRole);
      if (rolesToRemove.length > 0) {
        const { error: deleteError } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", entry.id)
          .neq("role", nextRole);
        if (deleteError) {
          toast.error("Could not remove previous role", {
            description: mapDatabaseError(deleteError),
          });
          await loadUsers(true);
          return;
        }
      }

      toast.success(`Role updated for ${entry.fullName}`, {
        description: `Assigned ${formatRoleLabel(nextRole)}.`,
      });
      await loadUsers(true);
      if (entry.id === currentUser?.id) {
        await refreshUserData();
      }
    } finally {
      setSavingUserId(null);
    }
  }

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matched = users.filter((entry) => {
      if (query) {
        const matchesNameOrEmail =
          entry.fullName.toLowerCase().includes(query) || entry.email.toLowerCase().includes(query);
        if (!matchesNameOrEmail) return false;
      }
      if (roleFilter === "unassigned") {
        if (entry.roles.length > 0) return false;
      } else if (roleFilter !== "all") {
        if (!entry.roles.includes(roleFilter)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return a.createdAtIso.localeCompare(b.createdAtIso);
        case "name_asc":
          return a.fullName.localeCompare(b.fullName, undefined, { sensitivity: "base" });
        case "name_desc":
          return b.fullName.localeCompare(a.fullName, undefined, { sensitivity: "base" });
        case "newest":
        default:
          return b.createdAtIso.localeCompare(a.createdAtIso);
      }
    });
  }, [roleFilter, search, sortBy, users]);

  const pagination = useMemo(() => paginateItems(filteredUsers, page, 10), [filteredUsers, page]);

  const hasUserFilters = search.trim() !== "" || roleFilter !== "all" || sortBy !== "newest";

  function clearUserFilters() {
    setSearch("");
    setRoleFilter("all");
    setSortBy("newest");
    setPage(1);
  }

  return (
    <section>
      <SectionTitle
        title="Manage users"
        description="Search accounts by name or email, filter by role, and update permissions."
      />
      <div className="mb-4 rounded-lg border border-border bg-card p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_210px]">
          <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
            <Search size={16} className="text-muted-foreground" />
            <span className="sr-only">Search users by name or email</span>
            <input
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value.slice(0, 80));
                setPage(1);
              }}
              placeholder="Search by name or email..."
              maxLength={80}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Clear user search"
              >
                <X size={15} />
              </button>
            )}
          </label>

          <select
            aria-label="Filter users by role"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value as "all" | AppRole | "unassigned");
              setPage(1);
            }}
          >
            <option value="all">All roles</option>
            <option value="student">Student</option>
            <option value="verifier">Verifier</option>
            <option value="admin">Admin</option>
            <option value="unassigned">Unassigned</option>
          </select>

          <select
            aria-label="Sort users"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value as UserSortOption);
              setPage(1);
            }}
          >
            <option value="newest">Joined: Newest first</option>
            <option value="oldest">Joined: Oldest first</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="name_desc">Name: Z to A</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
          <p className="font-medium text-muted-foreground">
            <strong className="text-foreground">{filteredUsers.length}</strong>{" "}
            {filteredUsers.length === 1 ? "user" : "users"} shown
            {users.length !== filteredUsers.length && ` of ${users.length} total`}
          </p>
          {hasUserFilters && (
            <Button type="button" variant="ghost" size="sm" onClick={clearUserFilters}>
              <X size={14} />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {loadingUsers ? (
        <TableSkeleton rows={5} columns={5} />
      ) : pagination.pageItems.length ? (
        <>
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-soft">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Current role</th>
                  <th className="px-4 py-3">Change role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagination.pageItems.map((entry) => {
                  const currentPrimary = resolvePrimaryRole(entry.roles) ?? "";
                  const draft = draftRoles[entry.id] ?? currentPrimary;
                  const isSelf = entry.id === currentUser?.id;
                  const isDirty =
                    Boolean(draft) && (draft !== currentPrimary || entry.roles.length > 1);
                  const isSaving = savingUserId === entry.id;

                  return (
                    <tr key={entry.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">
                          {entry.fullName}
                          {isSelf && (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{entry.email || "—"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {entry.roles.length > 0 ? (
                            entry.roles.map((r) => (
                              <span
                                key={r}
                                className="inline-flex rounded-full bg-campus-blue/10 px-2.5 py-0.5 text-[11px] font-bold text-campus-blue"
                              >
                                {formatRoleLabel(r)}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">Unassigned</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Role for ${entry.fullName}`}
                            value={draft}
                            disabled={Boolean(savingUserId) || isSelf}
                            onChange={(event) => {
                              const value = event.target.value as AppRole | "";
                              setDraftRoles((prev) => ({ ...prev, [entry.id]: value }));
                            }}
                            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                          >
                            {!draft && <option value="">Unassigned</option>}
                            <option value="student">Student</option>
                            <option value="verifier">Verifier</option>
                            <option value="admin">Admin</option>
                          </select>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={Boolean(savingUserId) || isSelf || !isDirty}
                            onClick={() => void saveUserRole(entry)}
                          >
                            {isSaving ? <Loader2 size={14} className="animate-spin" /> : "Save"}
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{entry.department}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(entry.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            currentPage={pagination.currentPage}
            totalItems={filteredUsers.length}
            pageSize={10}
            onPageChange={setPage}
            itemLabel="users"
          />
        </>
      ) : users.length === 0 ? (
        <EmptyState
          title="No user records visible"
          text="Campus accounts will appear here as soon as users sign up."
        />
      ) : (
        <EmptyState
          title="No matching users"
          text="No accounts match that name, email, or role filter. Clear filters to view all users."
          action={
            <Button variant="outline" onClick={clearUserFilters}>
              Clear filters
            </Button>
          }
        />
      )}
    </section>
  );
}

function CatalogPanel({
  title,
  entries,
  value,
  onValue,
  disabled,
  onAdd,
  onRename,
  onRemove,
}: {
  title: string;
  entries: { id: string; name: string }[];
  value: string;
  onValue: (value: string) => void;
  disabled: boolean;
  onAdd: () => void;
  onRename: (id: string, name: string) => Promise<boolean>;
  onRemove: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  async function commitRename(id: string) {
    const ok = await onRename(id, editingName);
    if (ok) {
      setEditingId(null);
      setEditingName("");
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onAdd();
        }}
      >
        <input
          className={inputClass}
          value={value}
          onChange={(event) => onValue(event.target.value.slice(0, 40))}
          maxLength={40}
          aria-label={`New ${title.toLowerCase()}`}
          placeholder="Add an entry"
          disabled={disabled}
        />
        <Button type="submit" size="icon" aria-label="Add entry" disabled={disabled}>
          <Plus size={17} />
        </Button>
      </form>
      <div className="mt-4 divide-y divide-border">
        {entries.length ? (
          entries.map((entry) => {
            const isEditing = editingId === entry.id;
            return (
              <div key={entry.id} className="flex items-center justify-between gap-2 py-2.5">
                {isEditing ? (
                  <form
                    className="flex flex-1 items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void commitRename(entry.id);
                    }}
                  >
                    <input
                      className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                      value={editingName}
                      onChange={(event) => setEditingName(event.target.value.slice(0, 40))}
                      maxLength={40}
                      aria-label={`Rename ${entry.name}`}
                      disabled={disabled}
                    />
                    <Button
                      type="submit"
                      size="icon"
                      variant="outline"
                      disabled={disabled}
                      aria-label={`Save ${entry.name}`}
                    >
                      <Check size={15} />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={disabled}
                      aria-label="Cancel rename"
                      onClick={() => {
                        setEditingId(null);
                        setEditingName("");
                      }}
                    >
                      <X size={15} />
                    </Button>
                  </form>
                ) : (
                  <>
                    <span className="text-sm font-medium">{entry.name}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={disabled}
                        aria-label={`Rename ${entry.name}`}
                        onClick={() => {
                          setEditingId(entry.id);
                          setEditingName(entry.name);
                        }}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={disabled}
                        aria-label={`Delete ${entry.name}`}
                        onClick={() => onRemove(entry.id)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        ) : (
          <p className="py-4 text-sm text-muted-foreground">No entries yet.</p>
        )}
      </div>
    </div>
  );
}
