import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  FileText,
  Grid2X2,
  HandHeart,
  List,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Menu,
  PackageSearch,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  UserRound,
  X,
  type LucideIcon,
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
  ItemCard,
  ItemGridSkeleton,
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
import {
  AdminDashboard,
  VerifierDashboard,
  type AdminTab,
  type VerifierSection,
} from "@/components/verifier-admin-pages";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatRoleLabel, getDashboardPath, type AppRole } from "@/lib/auth-helpers";
import {
  claimProofSchema,
  formatClaimStatus,
  formatItemStatus,
  itemStatusFilterOptions,
  itemTypeFilterOptions,
  makeReportSchema,
  mapDatabaseError,
  paginateItems,
  sortClaimsByDate,
  sortReportsByDate,
  type BrowseSearchParams,
  type BrowseSortOption,
  type CampusClaimRecord,
  type CampusItemRecord,
  type ClaimStatusDb,
  type DateSortOption,
  type ItemStatusDb,
  type ItemTypeDb,
  type MyClaimsSearchParams,
  type MyReportsSearchParams,
} from "@/lib/campusfind-data";
import {
  fetchClaimsForUser,
  fetchItemById,
  fetchItems,
  fetchUserClaimForItem,
} from "@/lib/campusfind-queries";
import { cn } from "@/lib/utils";

export type { AdminTab, VerifierSection };

type Screen =
  | "home"
  | "browse"
  | "detail"
  | "lost"
  | "found"
  | "student"
  | "my-reports"
  | "my-claims"
  | "notifications"
  | "verifier"
  | "admin"
  | "how"
  | "help"
  | "profile";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80, "Keep your name under 80 characters."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254, "Keep your email under 254 characters."),
  message: z
    .string()
    .trim()
    .min(10, "Add a little more detail.")
    .max(800, "Keep your message under 800 characters."),
});

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80, "Keep your name under 80 characters."),
  email: z
    .string()
    .trim()
    .email("Enter a valid campus email.")
    .max(254, "Keep your email under 254 characters."),
  department: z
    .string()
    .trim()
    .min(2, "Enter your department.")
    .max(80, "Keep this under 80 characters."),
});

type RoleNavItem = {
  label: string;
  to:
    | "/"
    | "/browse"
    | "/report-lost"
    | "/report-found"
    | "/my-reports"
    | "/my-claims"
    | "/student-dashboard"
    | "/verifier-dashboard"
    | "/admin-dashboard";
  search?: { section?: VerifierSection } | { tab?: AdminTab };
};

function getAllowedNavItems(roles: AppRole[]): RoleNavItem[] {
  const items: RoleNavItem[] = [];
  if (roles.includes("student")) {
    items.push(
      { label: "Home", to: "/" },
      { label: "Browse", to: "/browse" },
      { label: "Report lost", to: "/report-lost" },
      { label: "Report found", to: "/report-found" },
      { label: "My reports", to: "/my-reports" },
      { label: "My claims", to: "/my-claims" },
    );
  }
  if (roles.includes("verifier")) {
    items.push(
      { label: "Claims Queue", to: "/verifier-dashboard", search: { section: "queue" } },
      { label: "Claim Review", to: "/verifier-dashboard", search: { section: "review" } },
      { label: "Handover Log", to: "/verifier-dashboard", search: { section: "handovers" } },
    );
  }
  if (roles.includes("admin")) {
    items.push(
      { label: "Admin Dashboard", to: "/admin-dashboard", search: { tab: "Overview" } },
      { label: "Manage Users", to: "/admin-dashboard", search: { tab: "Users" } },
      { label: "Manage Catalog", to: "/admin-dashboard", search: { tab: "Catalog" } },
      { label: "Flagged", to: "/admin-dashboard", search: { tab: "Flagged" } },
    );
  }
  return items;
}

function Header() {
  const { user, profile, roles, primaryRole, signOut } = useAuth();
  const { unreadCount } = useCampusFind();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = getAllowedNavItems(roles);
  const hasRole = roles.length > 0;
  const dashboardPath = hasRole ? getDashboardPath(roles) : "/profile";
  const brandHomePath =
    primaryRole === "admin"
      ? "/admin-dashboard"
      : primaryRole === "verifier"
        ? "/verifier-dashboard"
        : primaryRole === "student"
          ? "/"
          : "/profile";
  const displayName = profile?.full_name?.trim() || user?.email || "Account";
  const roleSummary = roles.length > 0 ? roles.map(formatRoleLabel).join(", ") : "Member";

  async function handleLogout() {
    setSigningOut(true);
    setProfileOpen(false);
    setMobileOpen(false);
    try {
      await signOut();
      toast.success("Signed out");
      void navigate({ to: "/sign-in", replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur-md">
      <Container className="flex h-[72px] items-center justify-between gap-3">
        <Link
          to={brandHomePath}
          className="flex min-w-0 items-center gap-2.5"
          aria-label="CampusFind home"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <PackageSearch size={21} />
          </span>
          <span className="font-display text-lg font-extrabold text-foreground">CampusFind</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink key={`${item.to}-${item.label}`} item={item} />
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
            title={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
          >
            <Link to="/notifications">
              <Bell />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-campus-coral px-1 text-[10px] font-bold leading-none text-white ring-2 ring-card">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          </Button>
          <div className="relative hidden sm:block">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-border bg-background px-2.5"
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="grid size-6 place-items-center rounded-full bg-secondary text-secondary-foreground">
                <UserRound size={14} />
              </span>
              <span className="max-w-[150px] truncate">{displayName}</span>
              <ChevronDown size={14} />
            </Button>
            {profileOpen && (
              <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-lg border border-border bg-popover p-3 shadow-soft">
                <div className="px-2 pb-2">
                  <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {profile?.email || user?.email}
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-campus-blue/10 px-2.5 py-0.5 text-[11px] font-bold text-campus-blue">
                    {roleSummary}
                  </span>
                </div>
                <div className="my-2 border-t border-border" />
                {hasRole && (
                  <Link
                    to={dashboardPath}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                    onClick={() => setProfileOpen(false)}
                  >
                    <LayoutDashboardIcon /> My dashboard
                  </Link>
                )}
                {roles.includes("student") && (
                  <>
                    <Link
                      to="/my-reports"
                      className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                      onClick={() => setProfileOpen(false)}
                    >
                      <FileText size={16} /> My reports
                    </Link>
                    <Link
                      to="/my-claims"
                      className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                      onClick={() => setProfileOpen(false)}
                    >
                      <ClipboardCheck size={16} /> My claims
                    </Link>
                  </>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                  onClick={() => setProfileOpen(false)}
                >
                  <UserRound size={16} /> Profile
                </Link>
                {roles.includes("student") && (
                  <Link
                    to="/how-it-works"
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                    onClick={() => setProfileOpen(false)}
                  >
                    <CircleHelp size={16} /> Help &amp; guidance
                  </Link>
                )}
                <div className="my-2 border-t border-border" />
                <button
                  type="button"
                  disabled={signingOut}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                  onClick={() => void handleLogout()}
                >
                  <LogOut size={16} /> {signingOut ? "Signing out..." : "Log out"}
                </button>
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </Container>
      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-3 md:hidden">
          <div className="mx-auto mb-2 flex max-w-7xl items-center justify-between rounded-md bg-secondary/60 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{roleSummary}</p>
            </div>
          </div>
          <nav className="mx-auto grid max-w-7xl gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <MobileNavLink
                key={`${item.to}-${item.label}`}
                item={item}
                onClick={() => setMobileOpen(false)}
              />
            ))}
            {roles.includes("student") && (
              <MobileNavLink
                item={{ label: "Dashboard", to: "/student-dashboard" }}
                onClick={() => setMobileOpen(false)}
              />
            )}
            <MobileNavLink
              item={{ label: "Profile", to: "/profile" }}
              onClick={() => setMobileOpen(false)}
            />
            <button
              type="button"
              disabled={signingOut}
              className="flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
              onClick={() => void handleLogout()}
            >
              <LogOut size={16} />
              {signingOut ? "Signing out..." : "Log out"}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}

function LayoutDashboardIcon() {
  return <ClipboardCheck size={16} />;
}

function NavLink({ item }: { item: RoleNavItem }) {
  return (
    <Link
      to={item.to}
      search={item.search as never}
      className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {item.label}
    </Link>
  );
}

function MobileNavLink({
  item,
  onClick,
}: {
  item: { label: string; to: string; search?: RoleNavItem["search"] };
  onClick: () => void;
}) {
  return (
    <Link
      to={item.to as "/"}
      search={item.search as never}
      className="rounded-md px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary"
      onClick={onClick}
    >
      {item.label}
    </Link>
  );
}

function Footer() {
  const { roles, primaryRole } = useAuth();
  const brandHomePath =
    primaryRole === "admin"
      ? "/admin-dashboard"
      : primaryRole === "verifier"
        ? "/verifier-dashboard"
        : primaryRole === "student"
          ? "/"
          : "/profile";

  return (
    <footer className="mt-16 border-t border-border bg-card">
      <Container className="flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between">
        <Link to={brandHomePath} className="flex items-center gap-2 font-display font-bold">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <PackageSearch size={17} />
          </span>
          CampusFind
        </Link>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {roles.includes("student") && (
            <>
              <Link to="/how-it-works" className="hover:text-foreground">
                How it works
              </Link>
              <Link to="/help" className="hover:text-foreground">
                Contact &amp; help
              </Link>
              <Link to="/browse" className="hover:text-foreground">
                Browse items
              </Link>
            </>
          )}
          {roles.includes("verifier") && (
            <>
              <Link
                to="/verifier-dashboard"
                search={{ section: "queue" }}
                className="hover:text-foreground"
              >
                Claims Queue
              </Link>
              <Link
                to="/verifier-dashboard"
                search={{ section: "handovers" }}
                className="hover:text-foreground"
              >
                Handover Log
              </Link>
            </>
          )}
          {roles.includes("admin") && (
            <>
              <Link
                to="/admin-dashboard"
                search={{ tab: "Overview" }}
                className="hover:text-foreground"
              >
                Admin Dashboard
              </Link>
              <Link
                to="/admin-dashboard"
                search={{ tab: "Users" }}
                className="hover:text-foreground"
              >
                Manage Users
              </Link>
            </>
          )}
          <Link to="/profile" className="hover:text-foreground">
            Profile
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">A little help goes a long way.</p>
      </Container>
    </footer>
  );
}

function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="min-h-[65vh]">{children}</main>
      <Footer />
    </div>
  );
}

function HomePage() {
  const { setSearchQuery } = useCampusFind();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CampusItemRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHomeItems = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await fetchItems();
      setItems(data);
    } catch {
      if (!silent) setItems([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeItems();
    const channel = supabase
      .channel("campusfind-home-items")
      .on("postgres_changes", { event: "*", schema: "public", table: "items" }, () => {
        void loadHomeItems(true);
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadHomeItems]);

  const active = items.filter((item) => item.status === "open" || item.status === "claimed").length;
  const returned = items.filter((item) => item.status === "returned").length;
  const recent = items.slice(0, 4);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    setSearchQuery(trimmed);
    void navigate({
      to: "/browse",
      search: trimmed ? { q: trimmed } : {},
    });
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-secondary/60">
        <Container className="relative grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-primary">
              <Sparkles size={14} />A little help goes a long way
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Give lost things their <span className="text-primary">way back.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              A missing notebook, a found set of keys — bring campus items and their people back
              together.
            </p>
            <form
              onSubmit={search}
              className="mt-7 flex flex-col gap-2 rounded-lg border border-border bg-card p-2 shadow-soft sm:flex-row sm:items-center"
            >
              <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <Search size={19} className="shrink-0 text-muted-foreground" />
                <span className="sr-only">Search lost and found items</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  maxLength={80}
                  placeholder="Search a name, place, or detail..."
                  className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </label>
              <Button type="submit" size="lg" className="w-full sm:w-auto">
                Find an item <ArrowRight size={17} />
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link to="/report-lost">
                  <Plus size={16} />
                  Report lost item
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/report-found">
                  <HandHeart size={16} />I found something
                </Link>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg lg:ml-auto">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="rounded-lg border border-border bg-card p-4 shadow-soft sm:p-5">
                <span className="grid size-10 place-items-center rounded-md bg-campus-blue/10 text-campus-blue">
                  <Search size={20} />
                </span>
                <p className="mt-5 font-display text-2xl font-extrabold">Find</p>
                <p className="mt-1 text-sm text-muted-foreground">Browse what’s been found</p>
              </div>
              <div className="mt-7 rounded-lg border border-border bg-card p-4 shadow-soft sm:p-5">
                <span className="grid size-10 place-items-center rounded-md bg-campus-found-soft text-campus-found">
                  <BadgeCheck size={20} />
                </span>
                <p className="mt-5 font-display text-2xl font-extrabold">Claim</p>
                <p className="mt-1 text-sm text-muted-foreground">Share a detail to verify</p>
              </div>
              <div className="-mt-5 rounded-lg border border-border bg-card p-4 shadow-soft sm:p-5">
                <span className="grid size-10 place-items-center rounded-md bg-campus-lost-soft text-campus-lost">
                  <MapPin size={20} />
                </span>
                <p className="mt-5 font-display text-2xl font-extrabold">Return</p>
                <p className="mt-1 text-sm text-muted-foreground">Meet at a campus desk</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4 shadow-soft sm:p-5">
                <span className="grid size-10 place-items-center rounded-md bg-campus-yellow/20 text-foreground">
                  <HandHeart size={20} />
                </span>
                <p className="mt-5 font-display text-2xl font-extrabold">Reconnect</p>
                <p className="mt-1 text-sm text-muted-foreground">Make someone’s day</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Container className="py-9 sm:py-12">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            icon={Tag}
            label="Items reported"
            value={loading ? "—" : items.length}
            note="Across the campus community"
            tone="blue"
          />
          <StatCard
            icon={CheckCircle2}
            label="Returned"
            value={loading ? "—" : returned}
            note="Back with their owners"
            tone="green"
          />
          <StatCard
            icon={Clock3}
            label="Still active"
            value={loading ? "—" : active}
            note="Waiting for a match or claim"
            tone="coral"
          />
        </div>
        <div className="mt-12">
          <SectionTitle
            eyebrow="Fresh from around campus"
            title="Recently reported"
            description="The latest items posted by students and campus teams."
            action={
              <Button asChild variant="outline">
                <Link to="/browse">
                  Browse all items <ArrowRight size={16} />
                </Link>
              </Button>
            }
          />
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((key) => (
                <div key={key} className="overflow-hidden rounded-lg border border-border bg-card">
                  <div className="aspect-[1.45/1] animate-pulse bg-muted" />
                  <div className="space-y-3 p-4">
                    <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : recent.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No reports posted yet"
              text="Be the first to report a lost or found item on campus."
              action={
                <Button asChild>
                  <Link to="/report-lost">Report an item</Link>
                </Button>
              }
            />
          )}
        </div>
        <div className="mt-14 rounded-lg border border-border bg-card p-5 shadow-soft sm:p-8">
          <SectionTitle
            eyebrow="A simple loop"
            title="Three steps to a happy ending"
            description="No guesswork — just a clear path from missing to found."
          />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                number: "01",
                icon: FileText,
                title: "Share the details",
                text: "Report what you lost or found, and add when and where it happened.",
              },
              {
                number: "02",
                icon: Search,
                title: "Spot a match",
                text: "Browse recent reports and compare the details that matter.",
              },
              {
                number: "03",
                icon: HandHeart,
                title: "Make the handoff",
                text: "Answer a few proof questions, then arrange a safe campus pickup.",
              },
            ].map((step) => (
              <div key={step.number} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
                  <step.icon size={22} />
                </span>
                <div>
                  <p className="text-xs font-bold text-primary">STEP {step.number}</p>
                  <h3 className="mt-1 font-display text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-7">
            <Button asChild variant="outline">
              <Link to="/how-it-works">
                See how it works <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
        </div>
      </Container>
    </>
  );
}

const BROWSE_PAGE_SIZE = 12;
const LIST_PAGE_SIZE = 10;

function BrowsePage({ searchParams }: { searchParams?: BrowseSearchParams | undefined }) {
  const { categories, locations, setSearchQuery } = useCampusFind();
  const navigate = useNavigate();

  const urlQuery = searchParams?.q ?? "";
  const typeFilter: "all" | ItemTypeDb = searchParams?.type ?? "all";
  const categoryId = searchParams?.category ?? "all";
  const locationId = searchParams?.location ?? "all";
  const statusFilter: "all" | ItemStatusDb = searchParams?.status ?? "all";
  const dateRange: "any" | "week" | "month" = searchParams?.date ?? "any";
  const sortOption: BrowseSortOption = searchParams?.sort ?? "newest";
  const requestedPage = searchParams?.page ?? 1;

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [items, setItems] = useState<CampusItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  const updateBrowseSearch = useCallback(
    (patch: Partial<BrowseSearchParams>, options?: { resetPage?: boolean; replace?: boolean }) => {
      const resetPage = options?.resetPage ?? true;
      const next: BrowseSearchParams = {
        ...searchParams,
        ...patch,
      };
      if (resetPage) {
        delete next.page;
      }
      if (!next.q?.trim()) delete next.q;
      if (!next.type) delete next.type;
      if (!next.category || next.category === "all") delete next.category;
      if (!next.location || next.location === "all") delete next.location;
      if (!next.status) delete next.status;
      if (!next.date) delete next.date;
      if (!next.sort || next.sort === "newest") delete next.sort;
      if (!next.page || next.page < 2) delete next.page;

      void navigate({
        to: "/browse",
        search: next,
        replace: options?.replace ?? false,
      });
    },
    [navigate, searchParams],
  );

  useEffect(() => {
    const trimmedInput = searchInput.trim();
    const trimmedUrl = urlQuery.trim();
    if (trimmedInput === trimmedUrl) return;
    const timer = window.setTimeout(() => {
      setSearchQuery(trimmedInput);
      updateBrowseSearch({ q: trimmedInput || undefined }, { resetPage: true, replace: true });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput, urlQuery, setSearchQuery, updateBrowseSearch]);

  const loadBrowseItems = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setLoadError("");
      }
      try {
        const data = await fetchItems({
          search: urlQuery,
          type: typeFilter,
          categoryId,
          locationId,
          status: statusFilter,
          dateRange,
          sort: sortOption,
        });
        setItems(data);
      } catch (error) {
        if (!silent) {
          setLoadError(
            mapDatabaseError(
              error as { code?: string; message?: string },
              "Could not load campus items right now.",
            ),
          );
          setItems([]);
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [urlQuery, typeFilter, categoryId, locationId, statusFilter, dateRange, sortOption],
  );

  const loadBrowseRef = useRef(loadBrowseItems);
  loadBrowseRef.current = loadBrowseItems;
  const browseDisconnectedRef = useRef(false);

  useEffect(() => {
    void loadBrowseItems();
  }, [loadBrowseItems]);

  useEffect(() => {
    browseDisconnectedRef.current = false;
    const channel = supabase
      .channel("campusfind-browse-items")
      .on("postgres_changes", { event: "*", schema: "public", table: "items" }, () => {
        void loadBrowseRef.current(true);
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          browseDisconnectedRef.current = true;
        } else if (status === "SUBSCRIBED" && browseDisconnectedRef.current) {
          browseDisconnectedRef.current = false;
          void loadBrowseRef.current(true);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  function clearFilters() {
    setSearchInput("");
    setSearchQuery("");
    void navigate({ to: "/browse", search: {} });
  }

  const hasActiveFilters = Boolean(
    urlQuery.trim() ||
    typeFilter !== "all" ||
    categoryId !== "all" ||
    locationId !== "all" ||
    statusFilter !== "all" ||
    dateRange !== "any" ||
    sortOption !== "newest",
  );

  const pagination = useMemo(
    () => paginateItems(items, requestedPage, BROWSE_PAGE_SIZE),
    [items, requestedPage],
  );

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Campus lost & found"
        title="Browse items"
        description="Search titles and descriptions, combine filters, and sort recent reports."
        action={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/report-lost">Report lost</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/report-found">Report found</Link>
            </Button>
          </div>
        }
      />
      <div className="mb-4 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 shadow-soft sm:flex-row sm:items-center">
        <label className="flex min-w-0 flex-1 items-center gap-3 rounded-md border border-input bg-background px-3">
          <Search size={18} className="shrink-0 text-muted-foreground" />
          <span className="sr-only">Search items by title or description</span>
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value.slice(0, 80))}
            placeholder="Search by title or description..."
            className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            maxLength={80}
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => {
                setSearchInput("");
                setSearchQuery("");
                updateBrowseSearch({ q: undefined }, { resetPage: true, replace: true });
              }}
            >
              <X size={15} />
            </button>
          )}
        </label>
        <div
          className="flex items-center justify-end gap-1 rounded-md bg-muted p-1"
          aria-label="Item layout"
        >
          <Button
            variant={layout === "grid" ? "secondary" : "ghost"}
            size="icon"
            aria-label="Grid view"
            aria-pressed={layout === "grid"}
            onClick={() => setLayout("grid")}
          >
            <Grid2X2 size={17} />
          </Button>
          <Button
            variant={layout === "list" ? "secondary" : "ghost"}
            size="icon"
            aria-label="List view"
            aria-pressed={layout === "list"}
            onClick={() => setLayout("list")}
          >
            <List size={17} />
          </Button>
        </div>
      </div>
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <FilterSelect
          ariaLabel="Filter by type"
          value={typeFilter}
          onChange={(value) =>
            updateBrowseSearch({
              type: value === "all" ? undefined : (value as ItemTypeDb),
            })
          }
          options={itemTypeFilterOptions}
        />
        <FilterSelect
          ariaLabel="Filter by category"
          value={categoryId}
          onChange={(value) =>
            updateBrowseSearch({ category: value === "all" ? undefined : value })
          }
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
          ]}
        />
        <FilterSelect
          ariaLabel="Filter by location"
          value={locationId}
          onChange={(value) =>
            updateBrowseSearch({ location: value === "all" ? undefined : value })
          }
          options={[
            { value: "all", label: "All locations" },
            ...locations.map((loc) => ({ value: loc.id, label: loc.name })),
          ]}
        />
        <FilterSelect
          ariaLabel="Filter by status"
          value={statusFilter}
          onChange={(value) =>
            updateBrowseSearch({
              status: value === "all" ? undefined : (value as ItemStatusDb),
            })
          }
          options={itemStatusFilterOptions}
        />
        <FilterSelect
          ariaLabel="Filter by date"
          value={dateRange}
          onChange={(value) =>
            updateBrowseSearch({
              date: value === "any" ? undefined : (value as "week" | "month"),
            })
          }
          options={[
            { value: "any", label: "Any time" },
            { value: "week", label: "Past week" },
            { value: "month", label: "Past month" },
          ]}
        />
        <FilterSelect
          ariaLabel="Sort items"
          value={sortOption}
          onChange={(value) =>
            updateBrowseSearch({
              sort: value === "newest" ? undefined : (value as BrowseSortOption),
            })
          }
          options={[
            { value: "newest", label: "Sort: Newest first" },
            { value: "oldest", label: "Sort: Oldest first" },
            { value: "title_asc", label: "Sort: Title A to Z" },
          ]}
        />
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-semibold text-foreground" aria-live="polite">
          {loading
            ? "Searching reports..."
            : items.length === 0
              ? "0 results"
              : `${items.length} ${items.length === 1 ? "result" : "results"} (page ${pagination.currentPage} of ${pagination.totalPages})`}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={!hasActiveFilters && !searchInput}
          onClick={clearFilters}
        >
          <SlidersHorizontal size={15} />
          Clear filters
        </Button>
      </div>
      {loadError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={17} />
            {loadError}
          </span>
          <Button variant="outline" size="sm" onClick={() => void loadBrowseItems()}>
            Retry
          </Button>
        </div>
      )}
      {loading ? (
        <ItemGridSkeleton count={6} layout={layout} />
      ) : pagination.pageItems.length ? (
        <>
          <div
            className={cn(
              "grid gap-4",
              layout === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1",
            )}
          >
            {pagination.pageItems.map((item) => (
              <ItemCard key={item.id} item={item} layout={layout} />
            ))}
          </div>
          <PaginationBar
            currentPage={pagination.currentPage}
            totalItems={items.length}
            pageSize={BROWSE_PAGE_SIZE}
            itemLabel="items"
            onPageChange={(nextPage) =>
              updateBrowseSearch(
                { page: nextPage > 1 ? nextPage : undefined },
                { resetPage: false },
              )
            }
          />
        </>
      ) : (
        <EmptyState
          title={hasActiveFilters ? "No items match your filters" : "No items reported yet"}
          text={
            hasActiveFilters
              ? "Try clearing one or more filters, searching with fewer words, or switching the date range."
              : "Be the first to post a lost or found item on the campus board."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button asChild>
                <Link to="/report-lost">Report an item</Link>
              </Button>
            )
          }
        />
      )}
    </Container>
  );
}

function FilterSelect({
  ariaLabel,
  value,
  onChange,
  options,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="sr-only">{ariaLabel}</span>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function DetailPage({ itemId }: { itemId?: string | undefined }) {
  const { user } = useAuth();
  const [item, setItem] = useState<CampusItemRecord | null>(null);
  const [existingClaim, setExistingClaim] = useState<{
    id: string;
    status: ClaimStatusDb;
    proof_text: string;
    created_at: string;
  } | null>(null);
  const [suggested, setSuggested] = useState<CampusItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimOpen, setClaimOpen] = useState(false);
  const [proofText, setProofText] = useState("");
  const [proofError, setProofError] = useState("");
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!itemId) {
        setItem(null);
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      try {
        const [fetchedItem, userClaim] = await Promise.all([
          fetchItemById(itemId),
          user ? fetchUserClaimForItem(itemId, user.id) : Promise.resolve(null),
        ]);
        setItem(fetchedItem);
        setExistingClaim(userClaim);

        if (fetchedItem?.category_id) {
          const related = await fetchItems({ categoryId: fetchedItem.category_id, limit: 4 });
          setSuggested(related.filter((entry) => entry.id !== fetchedItem.id).slice(0, 3));
        } else {
          setSuggested([]);
        }
      } catch (error) {
        if (!silent) {
          toast.error("Could not load item details", {
            description: mapDatabaseError(error as { code?: string; message?: string }),
          });
          setItem(null);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [itemId, user],
  );

  useEffect(() => {
    void loadDetail();
    if (!itemId) return;

    const channel = supabase
      .channel(`campusfind-item-detail-${itemId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "items", filter: `id=eq.${itemId}` },
        () => {
          void loadDetail(true);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "claims", filter: `item_id=eq.${itemId}` },
        () => {
          void loadDetail(true);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [itemId, loadDetail]);

  if (loading) {
    return (
      <Container className="py-12">
        <div className="flex min-h-60 items-center justify-center rounded-lg border border-border bg-card shadow-soft">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 size={18} className="animate-spin text-primary" />
            Loading item details...
          </div>
        </div>
      </Container>
    );
  }

  if (!item) {
    return (
      <Container className="py-12">
        <EmptyState
          title="This item is no longer here"
          text="It may have been returned or removed from the board."
          action={
            <Button asChild>
              <Link to="/browse">Browse items</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  const isReporter = Boolean(user && item.reported_by === user.id);
  const hasAlreadyClaimed = Boolean(existingClaim);
  const showClaimButton =
    Boolean(user) &&
    item.type === "found" &&
    item.status === "open" &&
    !isReporter &&
    !hasAlreadyClaimed;

  async function handleClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !item || submittingClaim) return;

    const result = claimProofSchema.safeParse({ proofText });
    if (!result.success) {
      setProofError(result.error.issues[0]?.message ?? "Check your proof details.");
      return;
    }

    setSubmittingClaim(true);
    try {
      const { error } = await supabase.from("claims").insert({
        item_id: item.id,
        claimant_id: user.id,
        proof_text: result.data.proofText,
      });

      if (error) {
        toast.error("Could not submit claim", {
          description: mapDatabaseError(error),
        });
        return;
      }

      toast.success("Claim submitted", {
        description: "A campus verifier will review your ownership proof.",
      });
      setClaimOpen(false);
      setProofText("");
      setProofError("");
      await loadDetail();
    } finally {
      setSubmittingClaim(false);
    }
  }

  return (
    <Container className="py-8 sm:py-11">
      <Button asChild variant="ghost" size="sm" className="mb-5 -ml-2">
        <Link to="/browse">
          <ArrowLeft size={16} />
          Back to browse
        </Link>
      </Button>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <div>
          <PhotoPlaceholder categoryName={item.categoryName} large />
          <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-bold">About this item</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {item.description || "No additional description provided."}
            </p>
            <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <DetailFact icon={Tag} label="Category" value={item.categoryName} />
              <DetailFact icon={MapPin} label="Location" value={item.locationName} />
              <DetailFact icon={CalendarDays} label="Date" value={formatDate(item.date_occurred)} />
              {item.stored_at && (
                <DetailFact icon={ShieldCheck} label="Currently kept at" value={item.stored_at} />
              )}
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <div className="rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <KindPill kind={item.type} />
              <StatusPill status={item.status} />
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">
              {item.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Reported {formatDate(item.date_occurred)} near {item.locationName}
            </p>

            {showClaimButton && (
              <Button
                className="mt-6 w-full"
                size="lg"
                onClick={() => {
                  setProofText("");
                  setProofError("");
                  setClaimOpen(true);
                }}
              >
                Claim this item
                <ArrowRight size={17} />
              </Button>
            )}

            {isReporter && (
              <div className="mt-6 rounded-md border border-border bg-secondary/50 p-4 text-sm">
                <p className="font-semibold text-foreground">You reported this item</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.status === "open"
                    ? "You can edit or delete this report while its status is open."
                    : `This report is ${formatItemStatus(item.status).toLowerCase()}.`}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/my-reports">Manage in My reports</Link>
                </Button>
              </div>
            )}

            {!isReporter && existingClaim && (
              <div className="mt-6 rounded-md border border-border bg-secondary/50 p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">Claim submitted</p>
                  <StatusPill status={existingClaim.status} />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Your claim status is {formatClaimStatus(existingClaim.status).toLowerCase()}.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/my-claims">View in My claims</Link>
                </Button>
              </div>
            )}

            {!isReporter && !existingClaim && item.type === "found" && item.status !== "open" && (
              <div className="mt-6 rounded-md border border-border bg-muted/60 p-4 text-sm text-muted-foreground">
                This item is currently {formatItemStatus(item.status).toLowerCase()} and cannot be
                claimed.
              </div>
            )}

            {!isReporter && item.type === "lost" && (
              <Button asChild className="mt-6 w-full" size="lg" variant="outline">
                <Link to="/report-found">
                  <HandHeart size={17} />I found this item
                </Link>
              </Button>
            )}

            <p className="mt-3 text-center text-xs text-muted-foreground">
              Claims are checked by a campus verifier before pickup.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold">Status timeline</h2>
            <div className="mt-5 space-y-4">
              <TimelineRow
                active
                icon={CheckCircle2}
                title="Report posted"
                detail={`Added ${formatDate(item.date_occurred)}`}
              />
              <TimelineRow
                active={item.status !== "open"}
                icon={item.status === "returned" ? HandHeart : BadgeCheck}
                title={
                  item.status === "open"
                    ? "Open on campus board"
                    : item.status === "returned"
                      ? "Returned to its owner"
                      : `Status: ${formatItemStatus(item.status)}`
                }
                detail={
                  item.status === "open"
                    ? "Waiting for a verified claim or match."
                    : "Updated through campus verification."
                }
              />
              <TimelineRow
                active={item.status === "returned"}
                icon={HandHeart}
                title="Handoff complete"
                detail={
                  item.status === "returned"
                    ? "The item is back with its owner."
                    : "A verifier will coordinate safe campus pickup."
                }
              />
            </div>
          </div>
        </div>
      </div>
      {suggested.length > 0 && (
        <section className="mt-12">
          <SectionTitle eyebrow="Same category" title="More items to check" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suggested.map((entry) => (
              <ItemCard key={entry.id} item={entry} />
            ))}
          </div>
        </section>
      )}
      {claimOpen && (
        <Modal title="Prove ownership" onClose={() => !submittingClaim && setClaimOpen(false)}>
          <form className="space-y-4" onSubmit={handleClaim} noValidate>
            <p className="text-sm leading-6 text-muted-foreground">
              Share specific details only the owner of{" "}
              <strong className="text-foreground">{item.title}</strong> would know (minimum 10
              characters).
            </p>
            <FormField label="Ownership proof" error={proofError}>
              <textarea
                value={proofText}
                onChange={(event) => {
                  setProofText(event.target.value.slice(0, 600));
                  setProofError("");
                }}
                rows={4}
                maxLength={600}
                disabled={submittingClaim}
                placeholder="Describe unique marks, stickers, contents, or when and where you last had it..."
                className={inputClass}
              />
            </FormField>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={submittingClaim}
                onClick={() => setClaimOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingClaim}>
                {submittingClaim ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit claim <ArrowRight size={16} />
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

function DetailFact({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-primary">
        <Icon size={17} />
      </span>
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

function TimelineRow({
  icon: Icon,
  title,
  detail,
  active,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  active: boolean;
}) {
  return (
    <div className="flex gap-3">
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full",
          active ? "bg-campus-found-soft text-campus-found" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon size={16} />
      </span>
      <div>
        <p className={cn("text-sm font-semibold", !active && "text-muted-foreground")}>{title}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

function ReportPage({ kind }: { kind: "Lost" | "Found" }) {
  const { user } = useAuth();
  const { categories, locations, catalogLoading } = useCampusFind();
  const navigate = useNavigate();
  const [successId, setSuccessId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState({
    title: "",
    categoryId: "",
    description: "",
    date: "",
    locationId: "",
    storedAt: "",
  });
  const today = new Date().toISOString().slice(0, 10);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !user) return;

    const parsed = makeReportSchema(today).safeParse(values);
    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      });
    }
    if (kind === "Found" && values.storedAt.trim().length < 2) {
      nextErrors["storedAt"] = "Tell us where the item is being kept.";
    }
    if (Object.keys(nextErrors).length > 0 || !parsed.success) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from("items")
        .insert({
          title: parsed.data.title,
          type: kind === "Lost" ? "lost" : "found",
          category_id: parsed.data.categoryId,
          location_id: parsed.data.locationId,
          description: parsed.data.description,
          date_occurred: parsed.data.date,
          stored_at: kind === "Found" ? parsed.data.storedAt?.trim() || null : null,
          reported_by: user.id,
        })
        .select("id")
        .single();

      if (error || !data) {
        toast.error("Could not save report", {
          description: mapDatabaseError(error),
        });
        return;
      }

      setSuccessId(data.id);
      toast.success(kind === "Lost" ? "Lost item reported" : "Found item reported", {
        description: "Your report is now live on the campus board.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (successId) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl rounded-lg border border-border bg-card p-7 text-center shadow-soft sm:p-10">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-campus-found-soft text-campus-found">
            <CheckCircle2 size={32} />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            Report complete
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold">
            Your report is on the board.
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Thanks for helping the campus community reconnect with its things.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <Button asChild>
              <Link to="/items/$itemId" params={{ itemId: successId }}>
                View your report <ArrowRight size={16} />
              </Link>
            </Button>
            <Button variant="outline" onClick={() => void navigate({ to: "/my-reports" })}>
              Go to My reports
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow={kind === "Lost" ? "Need a hand finding it?" : "Found something on campus?"}
        title={kind === "Lost" ? "Report a lost item" : "Report a found item"}
        description={
          kind === "Lost"
            ? "Share the details you remember so someone can help bring it back."
            : "A few details can help the right person recognize what you found."
        }
      />
      <form className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]" onSubmit={submit} noValidate>
        <div className="space-y-5 rounded-lg border border-border bg-card p-5 shadow-soft sm:p-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Item name" error={errors["title"]}>
              <input
                className={inputClass}
                value={values.title}
                onChange={(event) => {
                  setValues((current) => ({ ...current, title: event.target.value.slice(0, 100) }));
                  setErrors((prev) => ({ ...prev, title: "" }));
                }}
                placeholder="e.g. Blue water bottle"
                maxLength={100}
                disabled={submitting}
              />
            </FormField>
            <FormField label="Category" error={errors["categoryId"]}>
              <select
                className={inputClass}
                value={values.categoryId}
                disabled={submitting || catalogLoading}
                onChange={(event) => {
                  setValues((current) => ({ ...current, categoryId: event.target.value }));
                  setErrors((prev) => ({ ...prev, categoryId: "" }));
                }}
              >
                <option value="">
                  {catalogLoading ? "Loading categories..." : "Choose a category"}
                </option>
                {categories.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Description" error={errors["description"]}>
            <textarea
              className={inputClass}
              rows={4}
              value={values.description}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  description: event.target.value.slice(0, 500),
                }));
                setErrors((prev) => ({ ...prev, description: "" }));
              }}
              placeholder="Color, marks, brand, or anything else that stands out..."
              maxLength={500}
              disabled={submitting}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={kind === "Lost" ? "When did you last see it?" : "When did you find it?"}
              error={errors["date"]}
            >
              <input
                className={inputClass}
                type="date"
                max={today}
                value={values.date}
                disabled={submitting}
                onChange={(event) => {
                  setValues((current) => ({ ...current, date: event.target.value }));
                  setErrors((prev) => ({ ...prev, date: "" }));
                }}
              />
            </FormField>
            <FormField
              label={kind === "Lost" ? "Where did you last see it?" : "Where did you find it?"}
              error={errors["locationId"]}
            >
              <select
                className={inputClass}
                value={values.locationId}
                disabled={submitting || catalogLoading}
                onChange={(event) => {
                  setValues((current) => ({ ...current, locationId: event.target.value }));
                  setErrors((prev) => ({ ...prev, locationId: "" }));
                }}
              >
                <option value="">
                  {catalogLoading ? "Loading locations..." : "Choose a location"}
                </option>
                {locations.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          {kind === "Found" && (
            <FormField label="Where is the item being kept?" error={errors["storedAt"]}>
              <input
                className={inputClass}
                value={values.storedAt}
                disabled={submitting}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    storedAt: event.target.value.slice(0, 120),
                  }));
                  setErrors((prev) => ({ ...prev, storedAt: "" }));
                }}
                maxLength={120}
                placeholder="e.g. Library help desk"
              />
            </FormField>
          )}
          <div className="border-t border-border pt-5">
            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Posting report...
                </>
              ) : (
                <>
                  Post report <ArrowRight size={17} />
                </>
              )}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Notifications about claims and matches will be sent to your account.
            </p>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-secondary/60 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck size={19} className="mt-0.5 shrink-0 text-primary" />
              <div>
                <h3 className="text-sm font-bold">A safe handoff</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  A campus verifier reviews ownership proof before coordinating pickup at a staffed
                  location.
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
            <h3 className="font-display text-sm font-bold">Tips for a quick match</h3>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-muted-foreground">
              <li>Keep the title clear and concise (3–100 characters).</li>
              <li>Mention distinctive marks, stickers, or accessories.</li>
              <li>You can edit or remove your report anytime while it remains open.</li>
            </ul>
          </div>
        </aside>
      </form>
    </Container>
  );
}

function MyReportsPage({ searchParams }: { searchParams?: MyReportsSearchParams | undefined }) {
  const { user } = useAuth();
  const { categories, locations } = useCampusFind();
  const navigate = useNavigate();

  const statusFilter: "all" | ItemStatusDb = searchParams?.status ?? "all";
  const sortOrder: DateSortOption = searchParams?.sort ?? "newest";
  const requestedPage = searchParams?.page ?? 1;

  const [reports, setReports] = useState<CampusItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<CampusItemRecord | null>(null);
  const [editValues, setEditValues] = useState({
    title: "",
    categoryId: "",
    description: "",
    date: "",
    locationId: "",
    storedAt: "",
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingItem, setDeletingItem] = useState<CampusItemRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  function updateReportsSearch(patch: Partial<MyReportsSearchParams>, resetPage = true) {
    const next: MyReportsSearchParams = {
      ...searchParams,
      ...patch,
    };
    if (resetPage) delete next.page;
    if (!next.status) delete next.status;
    if (!next.sort || next.sort === "newest") delete next.sort;
    if (!next.page || next.page < 2) delete next.page;
    void navigate({ to: "/my-reports", search: next });
  }

  const loadMyReports = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const data = await fetchItems({ reportedBy: user.id });
        setReports(data);
      } catch (error) {
        if (!silent) {
          toast.error("Could not load your reports", {
            description: mapDatabaseError(error as { code?: string; message?: string }),
          });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void loadMyReports();
    if (!user) return;

    const channel = supabase
      .channel(`campusfind-my-reports-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "items", filter: `reported_by=eq.${user.id}` },
        () => {
          void loadMyReports(true);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadMyReports, user]);

  function openEdit(item: CampusItemRecord) {
    setEditingItem(item);
    setEditValues({
      title: item.title,
      categoryId: item.category_id ?? "",
      description: item.description ?? "",
      date: item.date_occurred,
      locationId: item.location_id ?? "",
      storedAt: item.stored_at ?? "",
    });
    setEditErrors({});
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem || !user || savingEdit) return;

    const parsed = makeReportSchema(today).safeParse(editValues);
    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string" && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      });
    }
    if (editingItem.type === "found" && editValues.storedAt.trim().length < 2) {
      nextErrors["storedAt"] = "Tell us where the item is being kept.";
    }
    if (Object.keys(nextErrors).length > 0 || !parsed.success) {
      setEditErrors(nextErrors);
      return;
    }

    setSavingEdit(true);
    try {
      const { error } = await supabase
        .from("items")
        .update({
          title: parsed.data.title,
          category_id: parsed.data.categoryId,
          location_id: parsed.data.locationId,
          description: parsed.data.description,
          date_occurred: parsed.data.date,
          stored_at: editingItem.type === "found" ? parsed.data.storedAt?.trim() || null : null,
        })
        .eq("id", editingItem.id)
        .eq("reported_by", user.id)
        .eq("status", "open");

      if (error) {
        toast.error("Could not update report", {
          description: mapDatabaseError(error),
        });
        return;
      }

      toast.success("Report updated");
      setEditingItem(null);
      await loadMyReports();
    } finally {
      setSavingEdit(false);
    }
  }

  async function confirmDelete() {
    if (!deletingItem || !user || deleting) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from("items")
        .delete()
        .eq("id", deletingItem.id)
        .eq("reported_by", user.id)
        .eq("status", "open");

      if (error) {
        toast.error("Could not delete report", {
          description: mapDatabaseError(error),
        });
        return;
      }

      toast.success("Report deleted");
      setDeletingItem(null);
      await loadMyReports();
    } finally {
      setDeleting(false);
    }
  }

  const filteredReports = useMemo(() => {
    const filtered =
      statusFilter === "all" ? reports : reports.filter((item) => item.status === statusFilter);
    return sortReportsByDate(filtered, sortOrder);
  }, [reports, statusFilter, sortOrder]);

  const pagination = useMemo(
    () => paginateItems(filteredReports, requestedPage, LIST_PAGE_SIZE),
    [filteredReports, requestedPage],
  );

  const hasFilter = statusFilter !== "all" || sortOrder !== "newest";

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Your submissions"
        title="My reports"
        description="Manage the lost and found items you've posted. Editing and deletion are allowed while status is open."
        action={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/report-lost">
                <Plus size={15} />
                Report lost
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/report-found">
                <Plus size={15} />
                Report found
              </Link>
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-2 sm:flex sm:items-center">
          <FilterSelect
            ariaLabel="Filter reports by status"
            value={statusFilter}
            onChange={(value) =>
              updateReportsSearch({
                status: value === "all" ? undefined : (value as ItemStatusDb),
              })
            }
            options={itemStatusFilterOptions}
          />
          <FilterSelect
            ariaLabel="Sort reports by date"
            value={sortOrder}
            onChange={(value) =>
              updateReportsSearch({
                sort: value === "newest" ? undefined : (value as DateSortOption),
              })
            }
            options={[
              { value: "newest", label: "Date: Newest first" },
              { value: "oldest", label: "Date: Oldest first" },
            ]}
          />
        </div>
        <div className="flex items-center justify-between gap-3 text-sm sm:justify-end">
          <span className="font-semibold text-foreground" aria-live="polite">
            {loading
              ? "Loading..."
              : `${filteredReports.length} ${filteredReports.length === 1 ? "report" : "reports"}`}
          </span>
          {hasFilter && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void navigate({ to: "/my-reports", search: {} })}
            >
              <SlidersHorizontal size={14} />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : pagination.pageItems.length ? (
        <>
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-soft">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagination.pageItems.map((item) => {
                  const isOpen = item.status === "open";
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <Link
                          className="font-semibold hover:text-primary"
                          to="/items/$itemId"
                          params={{ itemId: item.id }}
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">{item.categoryName}</p>
                      </td>
                      <td className="px-4 py-3">
                        <KindPill kind={item.type} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.locationName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(item.date_occurred)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isOpen ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                              <Pencil size={14} />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setDeletingItem(item)}
                            >
                              <Trash2 size={14} />
                              Delete
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Locked ({formatItemStatus(item.status).toLowerCase()})
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            currentPage={pagination.currentPage}
            totalItems={filteredReports.length}
            pageSize={LIST_PAGE_SIZE}
            itemLabel="reports"
            onPageChange={(nextPage) =>
              updateReportsSearch({ page: nextPage > 1 ? nextPage : undefined }, false)
            }
          />
        </>
      ) : (
        <EmptyState
          title={statusFilter !== "all" ? `No ${statusFilter} reports` : "No reports yet"}
          text={
            statusFilter !== "all"
              ? "None of your reports currently have that status. Clear the filter to view all your reports."
              : "When you report a lost or found item, it will appear here so you can track or update it."
          }
          action={
            statusFilter !== "all" ? (
              <Button
                variant="outline"
                onClick={() => void navigate({ to: "/my-reports", search: {} })}
              >
                Show all reports
              </Button>
            ) : (
              <Button asChild>
                <Link to="/report-lost">Report a lost item</Link>
              </Button>
            )
          }
        />
      )}

      {editingItem && (
        <Modal title="Edit report" onClose={() => !savingEdit && setEditingItem(null)}>
          <form className="space-y-4" onSubmit={saveEdit} noValidate>
            <FormField label="Item name" error={editErrors["title"]}>
              <input
                className={inputClass}
                value={editValues.title}
                onChange={(event) => {
                  setEditValues((curr) => ({ ...curr, title: event.target.value.slice(0, 100) }));
                  setEditErrors((prev) => ({ ...prev, title: "" }));
                }}
                maxLength={100}
                disabled={savingEdit}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Category" error={editErrors["categoryId"]}>
                <select
                  className={inputClass}
                  value={editValues.categoryId}
                  disabled={savingEdit}
                  onChange={(event) => {
                    setEditValues((curr) => ({ ...curr, categoryId: event.target.value }));
                    setEditErrors((prev) => ({ ...prev, categoryId: "" }));
                  }}
                >
                  <option value="">Choose a category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Location" error={editErrors["locationId"]}>
                <select
                  className={inputClass}
                  value={editValues.locationId}
                  disabled={savingEdit}
                  onChange={(event) => {
                    setEditValues((curr) => ({ ...curr, locationId: event.target.value }));
                    setEditErrors((prev) => ({ ...prev, locationId: "" }));
                  }}
                >
                  <option value="">Choose a location</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <FormField label="Date" error={editErrors["date"]}>
              <input
                type="date"
                max={today}
                className={inputClass}
                value={editValues.date}
                disabled={savingEdit}
                onChange={(event) => {
                  setEditValues((curr) => ({ ...curr, date: event.target.value }));
                  setEditErrors((prev) => ({ ...prev, date: "" }));
                }}
              />
            </FormField>
            {editingItem.type === "found" && (
              <FormField label="Where is the item being kept?" error={editErrors["storedAt"]}>
                <input
                  className={inputClass}
                  value={editValues.storedAt}
                  disabled={savingEdit}
                  maxLength={120}
                  onChange={(event) => {
                    setEditValues((curr) => ({
                      ...curr,
                      storedAt: event.target.value.slice(0, 120),
                    }));
                    setEditErrors((prev) => ({ ...prev, storedAt: "" }));
                  }}
                />
              </FormField>
            )}
            <FormField label="Description" error={editErrors["description"]}>
              <textarea
                rows={3}
                className={inputClass}
                value={editValues.description}
                disabled={savingEdit}
                maxLength={500}
                onChange={(event) => {
                  setEditValues((curr) => ({
                    ...curr,
                    description: event.target.value.slice(0, 500),
                  }));
                  setEditErrors((prev) => ({ ...prev, description: "" }));
                }}
              />
            </FormField>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={savingEdit}
                onClick={() => setEditingItem(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check size={16} /> Save changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {deletingItem && (
        <Modal title="Delete report" onClose={() => !deleting && setDeletingItem(null)}>
          <p className="text-sm leading-6 text-muted-foreground">
            Are you sure you want to delete{" "}
            <strong className="text-foreground">{deletingItem.title}</strong>? This action cannot be
            undone.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeletingItem(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void confirmDelete()}
            >
              {deleting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Deleting...
                </>
              ) : (
                <>
                  <Trash2 size={16} /> Delete report
                </>
              )}
            </Button>
          </div>
        </Modal>
      )}
    </Container>
  );
}

function MyClaimsPage({ searchParams }: { searchParams?: MyClaimsSearchParams | undefined }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const statusFilter: "all" | ClaimStatusDb = searchParams?.status ?? "all";
  const sortOrder: DateSortOption = searchParams?.sort ?? "newest";
  const requestedPage = searchParams?.page ?? 1;

  const [claims, setClaims] = useState<CampusClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);

  function updateClaimsSearch(patch: Partial<MyClaimsSearchParams>, resetPage = true) {
    const next: MyClaimsSearchParams = {
      ...searchParams,
      ...patch,
    };
    if (resetPage) delete next.page;
    if (!next.status) delete next.status;
    if (!next.sort || next.sort === "newest") delete next.sort;
    if (!next.page || next.page < 2) delete next.page;
    void navigate({ to: "/my-claims", search: next });
  }

  const loadMyClaims = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const data = await fetchClaimsForUser(user.id);
        setClaims(data);
      } catch (error) {
        if (!silent) {
          toast.error("Could not load your claims", {
            description: mapDatabaseError(error as { code?: string; message?: string }),
          });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void loadMyClaims();
    if (!user) return;

    const channel = supabase
      .channel(`campusfind-my-claims-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "claims", filter: `claimant_id=eq.${user.id}` },
        () => {
          void loadMyClaims(true);
        },
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "handovers" }, () => {
        void loadMyClaims(true);
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadMyClaims, user]);

  const filteredClaims = useMemo(() => {
    const filtered =
      statusFilter === "all" ? claims : claims.filter((claim) => claim.status === statusFilter);
    return sortClaimsByDate(filtered, sortOrder);
  }, [claims, statusFilter, sortOrder]);

  const pagination = useMemo(
    () => paginateItems(filteredClaims, requestedPage, LIST_PAGE_SIZE),
    [filteredClaims, requestedPage],
  );

  const hasFilter = statusFilter !== "all" || sortOrder !== "newest";

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Claim tracking"
        title="My claims"
        description="Follow the verification status of items you've claimed."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/browse">Browse found items</Link>
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-2 sm:flex sm:items-center">
          <FilterSelect
            ariaLabel="Filter claims by status"
            value={statusFilter}
            onChange={(value) =>
              updateClaimsSearch({
                status: value === "all" ? undefined : (value as ClaimStatusDb),
              })
            }
            options={[
              { value: "all", label: "All statuses" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
            ]}
          />
          <FilterSelect
            ariaLabel="Sort claims by date"
            value={sortOrder}
            onChange={(value) =>
              updateClaimsSearch({
                sort: value === "newest" ? undefined : (value as DateSortOption),
              })
            }
            options={[
              { value: "newest", label: "Date: Newest first" },
              { value: "oldest", label: "Date: Oldest first" },
            ]}
          />
        </div>
        <div className="flex items-center justify-between gap-3 text-sm sm:justify-end">
          <span className="font-semibold text-foreground" aria-live="polite">
            {loading
              ? "Loading..."
              : `${filteredClaims.length} ${filteredClaims.length === 1 ? "claim" : "claims"}`}
          </span>
          {hasFilter && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void navigate({ to: "/my-claims", search: {} })}
            >
              <SlidersHorizontal size={14} />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <CardListSkeleton count={4} />
      ) : pagination.pageItems.length ? (
        <>
          <div className="space-y-4">
            {pagination.pageItems.map((claim) => (
              <div
                key={claim.id}
                className="rounded-lg border border-border bg-card p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    {claim.item ? (
                      <Link
                        to="/items/$itemId"
                        params={{ itemId: claim.item.id }}
                        className="font-display text-lg font-bold hover:text-primary"
                      >
                        {claim.item.title}
                      </Link>
                    ) : (
                      <p className="font-display text-lg font-bold">Campus item</p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {claim.item?.categoryName ?? "Item"} · {claim.item?.locationName ?? "Campus"}{" "}
                      · Submitted {formatDateTime(claim.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={claim.status} />
                    {claim.handover && <StatusPill status="handed_over" />}
                  </div>
                </div>
                <p className="mt-3 rounded-md bg-muted/60 p-3 text-sm text-foreground">
                  <span className="font-semibold">Your proof:</span> {claim.proof_text}
                </p>
                {claim.review_note && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    <strong className="text-foreground">Verifier note:</strong> {claim.review_note}
                  </p>
                )}
                {claim.handover && (
                  <p className="mt-2 text-xs text-campus-found">
                    Handed over to {claim.handover.received_by_name} on{" "}
                    {formatDateTime(claim.handover.handover_time)}.
                  </p>
                )}
              </div>
            ))}
          </div>
          <PaginationBar
            currentPage={pagination.currentPage}
            totalItems={filteredClaims.length}
            pageSize={LIST_PAGE_SIZE}
            itemLabel="claims"
            onPageChange={(nextPage) =>
              updateClaimsSearch({ page: nextPage > 1 ? nextPage : undefined }, false)
            }
          />
        </>
      ) : (
        <EmptyState
          title={statusFilter !== "all" ? `No ${statusFilter} claims` : "No claims yet"}
          text={
            statusFilter !== "all"
              ? "You do not have any claims with that status. Clear the filter to view all your claims."
              : "Browse found items on the campus board and submit ownership proof when you recognize yours."
          }
          action={
            statusFilter !== "all" ? (
              <Button
                variant="outline"
                onClick={() => void navigate({ to: "/my-claims", search: {} })}
              >
                Show all claims
              </Button>
            ) : (
              <Button asChild>
                <Link to="/browse">Browse found items</Link>
              </Button>
            )
          }
        />
      )}
    </Container>
  );
}

function StudentDashboard() {
  const { profile, user } = useAuth();
  const [reports, setReports] = useState<CampusItemRecord[]>([]);
  const [myClaims, setMyClaims] = useState<CampusClaimRecord[]>([]);
  const [matches, setMatches] = useState<CampusItemRecord[]>([]);
  const [claimStatusFilter, setClaimStatusFilter] = useState<"all" | ClaimStatusDb>("all");
  const [loading, setLoading] = useState(true);

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "there";

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const [userReports, userClaims, openFound] = await Promise.all([
          fetchItems({ reportedBy: user.id }),
          fetchClaimsForUser(user.id),
          fetchItems({ type: "found", status: "open", limit: 6 }),
        ]);
        setReports(userReports);
        setMyClaims(userClaims);
        setMatches(openFound.filter((entry) => entry.reported_by !== user.id).slice(0, 2));
      } catch (error) {
        if (!silent) {
          toast.error("Could not load dashboard", {
            description: mapDatabaseError(error as { code?: string; message?: string }),
          });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void loadDashboard();
    if (!user) return;

    const channel = supabase
      .channel(`campusfind-student-dashboard-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "items" }, () => {
        void loadDashboard(true);
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "claims", filter: `claimant_id=eq.${user.id}` },
        () => {
          void loadDashboard(true);
        },
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "handovers" }, () => {
        void loadDashboard(true);
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadDashboard, user]);

  const myOpenReports = useMemo(() => reports.filter((item) => item.status === "open"), [reports]);

  const claimCounts = useMemo(
    () => ({
      pending: myClaims.filter((claim) => claim.status === "pending").length,
      approved: myClaims.filter((claim) => claim.status === "approved").length,
      rejected: myClaims.filter((claim) => claim.status === "rejected").length,
    }),
    [myClaims],
  );

  const filteredClaims = useMemo(
    () =>
      claimStatusFilter === "all"
        ? myClaims
        : myClaims.filter((claim) => claim.status === claimStatusFilter),
    [myClaims, claimStatusFilter],
  );

  const myReturnedItems = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        title: string;
        categoryName: string;
        locationName: string;
        dateLabel: string;
        roleNote: string;
      }
    >();

    for (const item of reports) {
      if (item.status === "returned") {
        map.set(item.id, {
          id: item.id,
          title: item.title,
          categoryName: item.categoryName,
          locationName: item.locationName,
          dateLabel: formatDate(item.date_occurred),
          roleNote: "Reported by you",
        });
      }
    }

    for (const claim of myClaims) {
      if (
        claim.item &&
        claim.status === "approved" &&
        (claim.item.status === "returned" || Boolean(claim.handover))
      ) {
        map.set(claim.item.id, {
          id: claim.item.id,
          title: claim.item.title,
          categoryName: claim.item.categoryName,
          locationName: claim.item.locationName,
          dateLabel: claim.handover
            ? formatDate(claim.handover.handover_time)
            : formatDate(claim.item.date_occurred),
          roleNote: "Claimed & returned",
        });
      }
    }

    return [...map.values()];
  }, [reports, myClaims]);

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Your space"
        title={`Good to see you, ${firstName}`}
        description="Live summary of your open reports, claims by status, and returned items."
        action={
          <Button asChild>
            <Link to="/report-lost">
              <Plus size={16} />
              New report
            </Link>
          </Button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          icon={FileText}
          label="My open reports"
          value={loading ? "—" : myOpenReports.length}
          note={loading ? "Loading..." : `${reports.length} total reports submitted`}
          tone="blue"
        />
        <StatCard
          icon={ClipboardCheck}
          label="My claims"
          value={loading ? "—" : myClaims.length}
          note={
            loading
              ? "Loading..."
              : `${claimCounts.pending} pending · ${claimCounts.approved} approved · ${claimCounts.rejected} rejected`
          }
          tone="coral"
        />
        <StatCard
          icon={HandHeart}
          label="My returned items"
          value={loading ? "—" : myReturnedItems.length}
          note="Returned reports & completed pickups"
          tone="green"
        />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <SectionTitle
            title="My open reports"
            description="Items you reported that are currently open."
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/my-reports">
                  All reports ({reports.length}) <ArrowRight size={15} />
                </Link>
              </Button>
            }
          />
          {loading ? (
            <TableSkeleton rows={4} columns={4} />
          ) : myOpenReports.length ? (
            <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-soft">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-muted text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myOpenReports.slice(0, 5).map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <Link
                          className="font-semibold hover:text-primary"
                          to="/items/$itemId"
                          params={{ itemId: item.id }}
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">{item.categoryName}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.locationName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(item.date_occurred)}
                      </td>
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
              title="No open reports"
              text={
                reports.length > 0
                  ? "None of your submitted reports are currently open."
                  : "Report a lost or found item to get started."
              }
              action={
                <Button asChild variant="outline" size="sm">
                  <Link to="/report-lost">Report lost item</Link>
                </Button>
              }
            />
          )}
        </section>

        <section>
          <SectionTitle
            title="My claims by status"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/my-claims">
                  View all <ArrowRight size={15} />
                </Link>
              </Button>
            }
          />
          <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Claims by status">
            {(
              [
                { value: "all", label: `All (${myClaims.length})` },
                { value: "pending", label: `Pending (${claimCounts.pending})` },
                { value: "approved", label: `Approved (${claimCounts.approved})` },
                { value: "rejected", label: `Rejected (${claimCounts.rejected})` },
              ] as const
            ).map((entry) => (
              <Button
                key={entry.value}
                role="tab"
                aria-selected={claimStatusFilter === entry.value}
                size="sm"
                variant={claimStatusFilter === entry.value ? "secondary" : "outline"}
                onClick={() => setClaimStatusFilter(entry.value)}
              >
                {entry.label}
              </Button>
            ))}
          </div>
          <div className="space-y-3">
            {loading ? (
              <CardListSkeleton count={3} />
            ) : filteredClaims.length ? (
              filteredClaims.slice(0, 4).map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-lg border border-border bg-card p-4 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {claim.item ? (
                        <Link
                          to="/items/$itemId"
                          params={{ itemId: claim.item.id }}
                          className="font-semibold hover:text-primary"
                        >
                          {claim.item.title}
                        </Link>
                      ) : (
                        <p className="font-semibold">Campus item</p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        Submitted {formatDateTime(claim.created_at)}
                      </p>
                    </div>
                    <StatusPill status={claim.status} />
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title={
                  claimStatusFilter === "all" ? "No claims yet" : `No ${claimStatusFilter} claims`
                }
                text="When you recognize a found item, share proof to verify it."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link to="/browse">Browse found items</Link>
                  </Button>
                }
              />
            )}
          </div>
        </section>
      </div>

      <section className="mt-10">
        <SectionTitle
          title="My returned items"
          description="Items you reported or claimed that have been returned to their owner."
        />
        {loading ? (
          <CardListSkeleton count={2} />
        ) : myReturnedItems.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {myReturnedItems.map((entry) => (
              <Link
                key={entry.id}
                to="/items/$itemId"
                params={{ itemId: entry.id }}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-soft transition-colors hover:border-primary/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {entry.roleNote}
                    </span>
                    <StatusPill status="returned" />
                  </div>
                  <p className="mt-2 font-display text-base font-bold text-foreground">
                    {entry.title}
                  </p>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {entry.categoryName} · {entry.locationName} · {entry.dateLabel}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No returned items yet"
            text="Completed returns from your reports or approved claims will appear here."
          />
        )}
      </section>

      <section className="mt-10">
        <SectionTitle
          eyebrow="Worth a look"
          title="Recent found items"
          description="Open found items across campus."
        />
        {matches.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {matches.map((item) => (
              <ItemCard key={item.id} item={item} layout="list" />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No open found items"
            text="Check back later or browse all reports on the campus board."
            action={
              <Button asChild variant="outline">
                <Link to="/browse">Browse board</Link>
              </Button>
            }
          />
        )}
      </section>
    </Container>
  );
}

function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    notificationsLoading,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCampusFind();
  const [filter, setFilter] = useState<"All" | "Unread">("All");
  const [page, setPage] = useState(1);

  const entries = useMemo(
    () => notifications.filter((notification) => filter === "All" || !notification.is_read),
    [notifications, filter],
  );
  const pagination = useMemo(() => paginateItems(entries, page, LIST_PAGE_SIZE), [entries, page]);

  async function openNotice(id: string, isRead: boolean) {
    if (isRead) return;
    const ok = await markNotificationRead(id);
    if (ok) {
      toast.success("Notification marked as read");
    }
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Updates"
        title="Notifications"
        description={
          unreadCount > 0
            ? `You have ${unreadCount} unread ${unreadCount === 1 ? "notification" : "notifications"}. Updates arrive live.`
            : "All caught up. New claim and handover updates arrive here automatically."
        }
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0}
            onClick={() => {
              void markAllNotificationsRead().then((ok) => {
                if (ok) toast.success("All caught up");
              });
            }}
          >
            Mark all read
          </Button>
        }
      />
      <div
        className="mb-5 flex gap-1 rounded-md bg-muted p-1"
        role="tablist"
        aria-label="Notification filter"
      >
        {(
          [
            { value: "All", label: `All (${notifications.length})` },
            { value: "Unread", label: `Unread (${unreadCount})` },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.value}
            role="tab"
            aria-selected={filter === tab.value}
            variant={filter === tab.value ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setFilter(tab.value);
              setPage(1);
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>
      {notificationsLoading ? (
        <CardListSkeleton count={4} />
      ) : pagination.pageItems.length ? (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-soft">
            {pagination.pageItems.map((notification) => (
              <button
                key={notification.id}
                type="button"
                className={cn(
                  "flex w-full items-start gap-4 border-b border-border p-4 text-left transition-colors last:border-0 sm:p-5",
                  !notification.is_read
                    ? "bg-secondary/35 hover:bg-secondary/50"
                    : "hover:bg-muted/40",
                )}
                onClick={() => void openNotice(notification.id, notification.is_read)}
              >
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                  <Bell size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    {notification.message}
                    {!notification.is_read && <span className="size-2 rounded-full bg-primary" />}
                  </span>
                  {!notification.is_read && (
                    <span className="mt-1 block text-xs font-medium text-primary">
                      Click to mark as read
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(notification.created_at)}
                </span>
              </button>
            ))}
          </div>
          <PaginationBar
            currentPage={pagination.currentPage}
            totalItems={entries.length}
            pageSize={LIST_PAGE_SIZE}
            itemLabel="notifications"
            onPageChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title={filter === "Unread" ? "No unread notifications" : "You’re all caught up"}
          text={
            filter === "Unread"
              ? "Switch to All to review your earlier claim and handover updates."
              : "New claim decisions and handover updates will appear here automatically."
          }
          action={
            filter === "Unread" && notifications.length > 0 ? (
              <Button variant="outline" onClick={() => setFilter("All")}>
                Show all notifications
              </Button>
            ) : undefined
          }
        />
      )}
    </Container>
  );
}

function HowItWorksPage() {
  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="A clear path from missing to found"
        title="How CampusFind works"
        description="Share a few useful details, then let the campus community help close the loop."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            n: "01",
            icon: FileText,
            title: "Report it",
            body: "Choose lost or found, add a clear description, date, and nearby campus location.",
          },
          {
            n: "02",
            icon: Search,
            title: "Look for a match",
            body: "Search by category, location, date, or a detail you remember. New reports appear as they’re posted.",
          },
          {
            n: "03",
            icon: ShieldCheck,
            title: "Verify and hand off",
            body: "Claimants submit ownership proof. A campus verifier checks the details before arranging a pickup.",
          },
        ].map((step) => (
          <div key={step.n} className="rounded-lg border border-border bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="grid size-12 place-items-center rounded-lg bg-secondary text-primary">
                <step.icon size={23} />
              </span>
              <span className="font-display text-2xl font-extrabold text-primary/40">{step.n}</span>
            </div>
            <h2 className="mt-5 font-display text-xl font-bold">{step.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-lg border border-border bg-secondary/60 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
              Ready when you are
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold">
              Start with one small detail.
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Every helpful report makes the next reunion more likely.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/report-lost">Report lost</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/report-found">Report found</Link>
            </Button>
          </div>
        </div>
      </div>
    </Container>
  );
}

function HelpPage() {
  const [open, setOpen] = useState("claim");
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const faqs = [
    {
      id: "claim",
      question: "How do I claim a found item?",
      answer:
        "Open the item report and submit ownership proof with details only the owner would know. A campus verifier will review your response.",
    },
    {
      id: "pickup",
      question: "Where are found items kept?",
      answer:
        "The report shows the current handoff point, such as a staffed library or student services desk. Check the listing before heading over.",
    },
    {
      id: "edit",
      question: "Can I edit or delete a report?",
      answer: "Yes, open My reports to edit or delete any report while its status is still open.",
    },
  ];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = contactSchema.safeParse(values);
    if (!result.success) {
      const next: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string") next[key] = issue.message;
      });
      setErrors(next);
      return;
    }
    toast.success("Message sent", { description: "The campus team will be in touch." });
    setValues({ name: "", email: "", message: "" });
    setErrors({});
  }
  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="We’re here to help"
        title="Contact & help"
        description="Find a quick answer or send the campus team a note."
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
        <section>
          <h2 className="mb-4 font-display text-xl font-bold">Common questions</h2>
          <div className="divide-y divide-border rounded-lg border border-border bg-card shadow-soft">
            {faqs.map((faq) => (
              <div key={faq.id}>
                <button
                  className="flex w-full items-center justify-between gap-3 p-4 text-left font-semibold"
                  aria-expanded={open === faq.id}
                  onClick={() => setOpen(open === faq.id ? "" : faq.id)}
                >
                  {faq.question}
                  <ChevronDown
                    size={17}
                    className={cn("shrink-0 transition-transform", open === faq.id && "rotate-180")}
                  />
                </button>
                {open === faq.id && (
                  <p className="px-4 pb-4 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <Mail size={18} className="text-primary" />
            <h2 className="font-display text-xl font-bold">Send a message</h2>
          </div>
          <form className="mt-5 space-y-4" onSubmit={submit} noValidate>
            <FormField label="Your name" error={errors["name"]}>
              <input
                className={inputClass}
                value={values.name}
                onChange={(event) =>
                  setValues((current) => ({ ...current, name: event.target.value.slice(0, 80) }))
                }
                maxLength={80}
              />
            </FormField>
            <FormField label="Email" error={errors["email"]}>
              <input
                className={inputClass}
                type="email"
                value={values.email}
                onChange={(event) =>
                  setValues((current) => ({ ...current, email: event.target.value.slice(0, 254) }))
                }
                maxLength={254}
              />
            </FormField>
            <FormField label="How can we help?" error={errors["message"]}>
              <textarea
                className={inputClass}
                rows={4}
                value={values.message}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    message: event.target.value.slice(0, 800),
                  }))
                }
                maxLength={800}
              />
            </FormField>
            <Button type="submit" className="w-full">
              Send message <ArrowRight size={16} />
            </Button>
          </form>
        </section>
      </div>
    </Container>
  );
}

function ProfilePage() {
  const { user, profile, roles, refreshUserData } = useAuth();
  const [values, setValues] = useState({
    name: profile?.full_name ?? "",
    email: profile?.email ?? user?.email ?? "",
    department: profile?.department ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValues({
      name: profile?.full_name ?? "",
      email: profile?.email ?? user?.email ?? "",
      department: profile?.department ?? "",
    });
  }, [profile, user?.email]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const result = profileSchema.safeParse(values);
    if (!result.success) {
      const next: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string") next[key] = issue.message;
      });
      setErrors(next);
      return;
    }

    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          full_name: result.data.name,
          email: user.email ?? result.data.email,
          department: result.data.department,
        },
        { onConflict: "id" },
      );

      if (error) {
        toast.error("Could not save profile", { description: mapDatabaseError(error) });
        return;
      }

      await refreshUserData();
      toast.success("Profile saved");
      setErrors({});
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Your account"
        title="Profile"
        description="Manage your campus contact details and view your assigned role."
      />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="rounded-lg border border-border bg-card p-6 text-center shadow-soft">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary text-primary">
            <UserRound size={34} />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold">
            {values.name || user?.email || "Campus member"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {values.department || "No department set"}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {roles.length > 0 ? (
              roles.map((r) => (
                <span
                  key={r}
                  className="inline-flex rounded-full bg-campus-blue/10 px-3 py-1 text-xs font-bold text-campus-blue"
                >
                  {formatRoleLabel(r)}
                </span>
              ))
            ) : (
              <span className="inline-flex rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                No role assigned
              </span>
            )}
          </div>
        </aside>
        <form
          className="space-y-5 rounded-lg border border-border bg-card p-5 shadow-soft sm:p-7"
          onSubmit={submit}
          noValidate
        >
          <h2 className="font-display text-xl font-bold">Personal details</h2>
          <FormField label="Full name" error={errors["name"]}>
            <input
              className={inputClass}
              value={values.name}
              onChange={(event) =>
                setValues((current) => ({ ...current, name: event.target.value.slice(0, 80) }))
              }
              maxLength={80}
              disabled={saving}
            />
          </FormField>
          <FormField label="Email" error={errors["email"]}>
            <input
              className={cn(inputClass, "cursor-not-allowed bg-muted/60 text-muted-foreground")}
              type="email"
              value={values.email}
              readOnly
              disabled
              maxLength={254}
            />
          </FormField>
          <FormField label="Department" error={errors["department"]}>
            <input
              className={inputClass}
              value={values.department}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  department: event.target.value.slice(0, 80),
                }))
              }
              placeholder="e.g. Computer Science"
              maxLength={80}
              disabled={saving}
            />
          </FormField>
          <div className="border-t border-border pt-5">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Saving...
                </>
              ) : (
                <>
                  Save changes <Check size={16} />
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </Container>
  );
}

const allowedRolesByScreen: Record<Screen, readonly AppRole[]> = {
  home: ["student"],
  browse: ["student"],
  detail: ["student"],
  lost: ["student"],
  found: ["student"],
  student: ["student"],
  "my-reports": ["student"],
  "my-claims": ["student"],
  how: ["student"],
  help: ["student"],
  verifier: ["verifier"],
  admin: ["admin"],
  notifications: ["student", "verifier", "admin"],
  profile: ["student", "verifier", "admin"],
};

function AccessDeniedPage() {
  const { roles, signOut } = useAuth();
  const navigate = useNavigate();
  const hasRole = roles.length > 0;
  const dashboardPath = getDashboardPath(roles);
  const roleLabel = hasRole ? roles.map(formatRoleLabel).join(", ") : "Unassigned";

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-lg rounded-lg border border-border bg-card p-7 text-center shadow-soft sm:p-10">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-campus-lost-soft text-campus-lost">
          <ShieldAlert size={30} />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-campus-lost">
          Access denied
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
          You don&apos;t have permission to view this page
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {hasRole
            ? `Your account is signed in with the ${roleLabel} role, which cannot open this section.`
            : "No campus role has been assigned to your account yet. Contact an administrator or sign out."}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          {hasRole ? (
            <Button asChild>
              <Link to={dashboardPath}>
                Go to my dashboard <ArrowRight size={16} />
              </Link>
            </Button>
          ) : (
            <Button
              onClick={() => {
                void signOut().then(() => navigate({ to: "/sign-in", replace: true }));
              }}
            >
              <LogOut size={16} />
              Sign out
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/profile">View profile</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}

export function CampusFindPage({
  page,
  itemId,
  verifierSection,
  adminTab,
  browseSearch,
  myReportsSearch,
  myClaimsSearch,
}: {
  page: Screen;
  itemId?: string | undefined;
  verifierSection?: VerifierSection | undefined;
  adminTab?: AdminTab | undefined;
  browseSearch?: BrowseSearchParams | undefined;
  myReportsSearch?: MyReportsSearchParams | undefined;
  myClaimsSearch?: MyClaimsSearchParams | undefined;
}) {
  const { session, roles, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !session) {
      void navigate({ to: "/sign-in", replace: true });
    }
  }, [loading, session, navigate]);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-5 py-4 shadow-soft">
          <Loader2 size={18} className="animate-spin text-primary" />
          <span className="text-sm font-medium text-muted-foreground">
            {loading ? "Checking your campus session..." : "Redirecting to sign in..."}
          </span>
        </div>
      </div>
    );
  }

  const allowedRoles = allowedRolesByScreen[page];
  const hasAccess = allowedRoles.some((role) => roles.includes(role));

  if (!hasAccess) {
    return (
      <AppFrame>
        <AccessDeniedPage />
      </AppFrame>
    );
  }

  let content: ReactNode;
  switch (page) {
    case "home":
      content = <HomePage />;
      break;
    case "browse":
      content = <BrowsePage searchParams={browseSearch} />;
      break;
    case "detail":
      content = <DetailPage itemId={itemId} />;
      break;
    case "lost":
      content = <ReportPage kind="Lost" />;
      break;
    case "found":
      content = <ReportPage kind="Found" />;
      break;
    case "student":
      content = <StudentDashboard />;
      break;
    case "my-reports":
      content = <MyReportsPage searchParams={myReportsSearch} />;
      break;
    case "my-claims":
      content = <MyClaimsPage searchParams={myClaimsSearch} />;
      break;
    case "notifications":
      content = <NotificationsPage />;
      break;
    case "verifier":
      content = <VerifierDashboard section={verifierSection} />;
      break;
    case "admin":
      content = <AdminDashboard initialTab={adminTab} />;
      break;
    case "how":
      content = <HowItWorksPage />;
      break;
    case "help":
      content = <HelpPage />;
      break;
    case "profile":
      content = <ProfilePage />;
      break;
    default:
      content = (
        <Container className="py-12">
          <EmptyState
            title="Page not found"
            text="This page may have moved. Head back to the campus board."
            action={
              <Button asChild>
                <Link to={getDashboardPath(roles)}>Go to dashboard</Link>
              </Button>
            }
          />
        </Container>
      );
  }
  return <AppFrame>{content}</AppFrame>;
}
