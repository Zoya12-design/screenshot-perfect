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
  Container,
  EmptyState,
  FormField,
  KindPill,
  Modal,
  PhotoPlaceholder,
  SectionTitle,
  StatCard,
  StatusPill,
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
  mapDatabaseError,
  reviewClaimSchema,
  type CampusClaimRecord,
  type CampusHandoverRecord,
  type CampusItemRecord,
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
        <div className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-card p-8 shadow-soft">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 size={18} className="animate-spin text-primary" />
            Loading claims and handover records...
          </div>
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
                description="Pending claims awaiting ownership verification."
              />
              {pendingClaims.length ? (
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
                      {pendingClaims.map((claim) => (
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
                              Review
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No pending claims"
                  text="All submitted claims have been reviewed."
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
                  <div className="rounded-lg border border-dashed border-border bg-card/70 p-6 text-center text-sm text-muted-foreground">
                    No approved claims are waiting for handover right now.
                  </div>
                )}
              </section>

              <section className="mt-9">
                <SectionTitle
                  title="Completed handovers"
                  description="Verified pickups recorded in the handover log."
                />
                <div className="rounded-lg border border-border bg-card shadow-soft">
                  {handovers.length ? (
                    handovers.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4 last:border-0"
                      >
                        <div>
                          <p className="font-semibold">{entry.itemTitle}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Received by{" "}
                            <strong className="text-foreground">{entry.received_by_name}</strong> ·
                            Handed by {entry.handedByName} · {formatDateTime(entry.handover_time)}
                          </p>
                          {entry.notes && (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              Notes: {entry.notes}
                            </p>
                          )}
                        </div>
                        <StatusPill status="handed_over" />
                      </div>
                    ))
                  ) : (
                    <p className="p-6 text-center text-sm text-muted-foreground">
                      No completed handovers recorded yet.
                    </p>
                  )}
                </div>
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
                  {loadingItems ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-muted-foreground">
                        Loading recent reports...
                      </td>
                    </tr>
                  ) : items.length ? (
                    items.slice(0, 5).map((item) => (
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
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-muted-foreground">
                        No reports in the database yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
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
          {loadingItems ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              Loading reports...
            </div>
          ) : items.length ? (
            <div className="space-y-3">
              {items.map((item) => (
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
          ) : (
            <EmptyState title="No reports found" text="Reported items will appear here." />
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
}

function UsersPanel() {
  const { user: currentUser, refreshUserData } = useAuth();
  const [filter, setFilter] = useState("");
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

  const visible = users.filter((entry) =>
    `${entry.fullName} ${entry.email} ${entry.roles.join(" ")} ${entry.department}`
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );

  return (
    <section>
      <SectionTitle
        title="Manage users"
        description="Review registered campus accounts and update assigned roles."
      />
      <label className="mb-4 flex max-w-lg items-center gap-2 rounded-md border border-input bg-card px-3">
        <Search size={16} className="text-muted-foreground" />
        <span className="sr-only">Search users</span>
        <input
          className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
          value={filter}
          onChange={(event) => setFilter(event.target.value.slice(0, 80))}
          placeholder="Search by name, email, or role"
          maxLength={80}
        />
      </label>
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
            {loadingUsers ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-sm text-muted-foreground">
                  Loading campus accounts...
                </td>
              </tr>
            ) : (
              visible.map((entry) => {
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
              })
            )}
          </tbody>
        </table>
        {!loadingUsers && visible.length === 0 && (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {users.length === 0 ? "No user records visible." : "No users match that search."}
          </p>
        )}
      </div>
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
