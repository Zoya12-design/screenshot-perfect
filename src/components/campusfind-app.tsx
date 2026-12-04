import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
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
  FolderKanban,
  Grid2X2,
  HandHeart,
  LayoutDashboard,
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
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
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
  Breadcrumbs,
  CardListSkeleton,
  ConfirmDialog,
  Container,
  ControlTooltip,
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
  cardSurfaceClass,
  formatDate,
  formatDateTime,
  getInputClass,
  inputClass,
  tableHeadClass,
  tableWrapperClass,
} from "@/components/campusfind-ui";
import {
  AdminDashboard,
  VerifierDashboard,
  type AdminTab,
  type VerifierSection,
} from "@/components/verifier-admin-pages";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  formatRoleLabel,
  getDashboardPath,
  sanitizeRedirectPath,
  type AppRole,
} from "@/lib/auth-helpers";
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

export function useDocumentTitle(title: string) {
  useEffect(() => {
    if (typeof document !== "undefined" && title) {
      document.title = title;
    }
  }, [title]);
}

function getBrandHomePath(
  primaryRole: AppRole | null,
): "/" | "/verifier-dashboard" | "/admin-dashboard" | "/profile" {
  if (primaryRole === "admin") return "/admin-dashboard";
  if (primaryRole === "verifier") return "/verifier-dashboard";
  if (primaryRole === "student") return "/";
  return "/profile";
}

function ReportItemAction({
  label = "Report an item",
  size = "default",
  variant = "default",
  fullWidth = false,
}: {
  label?: string;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline";
  fullWidth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-block", fullWidth && "w-full sm:w-auto")}
    >
      <Button
        type="button"
        variant={variant}
        size={size}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn("gap-2", fullWidth && "w-full sm:w-auto")}
        onClick={() => setOpen((current) => !current)}
      >
        <Plus size={16} />
        {label}
        <ChevronDown size={14} className={cn("transition-transform", open && "rotate-180")} />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+8px)] z-50 w-64 rounded-lg border border-border bg-popover p-2 shadow-soft"
        >
          <Link
            to="/report-lost"
            role="menuitem"
            className="flex items-start gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-accent"
            onClick={() => setOpen(false)}
          >
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-campus-lost-soft text-campus-lost">
              <PackageSearch size={16} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">Report Lost Item</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Post details of something you lost
              </span>
            </span>
          </Link>
          <Link
            to="/report-found"
            role="menuitem"
            className="mt-1 flex items-start gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-accent"
            onClick={() => setOpen(false)}
          >
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-campus-found-soft text-campus-found">
              <HandHeart size={16} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">Report Found Item</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Help return an item you found
              </span>
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

function Header() {
  const { user, profile, roles, primaryRole, signOut } = useAuth();
  const { unreadCount } = useCampusFind();
  const navigate = useNavigate();
  const location = useRouterState({ select: (state) => state.location });
  const pathname = location.pathname;
  const searchRecord = location.search as Record<string, unknown>;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [reportMenuOpen, setReportMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  const isStudent = roles.includes("student");
  const isVerifier = roles.includes("verifier");
  const isAdmin = roles.includes("admin");
  const hasRole = roles.length > 0;
  const dashboardPath = hasRole ? getDashboardPath(roles) : "/profile";
  const brandHomePath = getBrandHomePath(primaryRole);
  const displayName = profile?.full_name?.trim() || user?.email || "Account";
  const roleSummary = roles.length > 0 ? roles.map(formatRoleLabel).join(", ") : "Member";

  const activeVerifierSection =
    pathname === "/verifier-dashboard"
      ? ((searchRecord["section"] as VerifierSection | undefined) ?? "queue")
      : null;
  const activeAdminTab =
    pathname === "/admin-dashboard"
      ? ((searchRecord["tab"] as AdminTab | undefined) ?? "Overview")
      : null;

  const isBrowseActive = pathname === "/browse" || pathname.startsWith("/items/");
  const isReportActive = pathname === "/report-lost" || pathname === "/report-found";
  const isAdminManageActive =
    activeAdminTab === "Users" || activeAdminTab === "Catalog" || activeAdminTab === "Flagged";

  // Close menus whenever route/search changes
  const locationKey = `${pathname}?${location.searchStr ?? ""}`;
  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    setReportMenuOpen(false);
    setAdminMenuOpen(false);
  }, [locationKey]);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
        setReportMenuOpen(false);
        setAdminMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setReportMenuOpen(false);
        setAdminMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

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
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur-md"
    >
      <Container className="flex h-[72px] items-center justify-between gap-4">
        <Link
          to={brandHomePath}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
          aria-label="CampusFind home"
          onClick={() => setMobileOpen(false)}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <PackageSearch size={21} />
          </span>
          <span className="font-display text-lg font-extrabold text-foreground">CampusFind</span>
        </Link>

        <nav className="hidden min-w-0 items-center gap-1 lg:flex" aria-label="Main navigation">
          {isStudent && (
            <>
              <NavLink to="/" label="Home" active={pathname === "/"} />
              <NavLink to="/browse" label="Browse" active={isBrowseActive} />

              <div className="relative">
                <button
                  type="button"
                  aria-expanded={reportMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setReportMenuOpen((open) => !open);
                    setAdminMenuOpen(false);
                    setProfileOpen(false);
                  }}
                  className={cn(
                    "relative inline-flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors",
                    isReportActive
                      ? "bg-primary/10 font-bold text-primary after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                      : "font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  Report Item
                  <ChevronDown
                    size={14}
                    className={cn("transition-transform", reportMenuOpen && "rotate-180")}
                  />
                </button>
                {reportMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-[calc(100%+10px)] z-50 w-56 rounded-lg border border-border bg-popover p-1.5 shadow-soft"
                  >
                    <Link
                      to="/report-lost"
                      role="menuitem"
                      aria-current={pathname === "/report-lost" ? "page" : undefined}
                      onClick={() => setReportMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        pathname === "/report-lost"
                          ? "bg-primary/10 font-bold text-primary"
                          : "font-medium text-foreground hover:bg-accent",
                      )}
                    >
                      <PackageSearch size={16} className="text-campus-lost" />
                      Report Lost Item
                    </Link>
                    <Link
                      to="/report-found"
                      role="menuitem"
                      aria-current={pathname === "/report-found" ? "page" : undefined}
                      onClick={() => setReportMenuOpen(false)}
                      className={cn(
                        "mt-0.5 flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        pathname === "/report-found"
                          ? "bg-primary/10 font-bold text-primary"
                          : "font-medium text-foreground hover:bg-accent",
                      )}
                    >
                      <HandHeart size={16} className="text-campus-found" />
                      Report Found Item
                    </Link>
                  </div>
                )}
              </div>

              <NavLink to="/my-reports" label="My Reports" active={pathname === "/my-reports"} />
              <NavLink to="/my-claims" label="My Claims" active={pathname === "/my-claims"} />
              <NavLink
                to="/notifications"
                label="Notifications"
                active={pathname === "/notifications"}
                badgeCount={unreadCount}
              />
            </>
          )}

          {isVerifier && (
            <>
              <NavLink
                to="/verifier-dashboard"
                search={{ section: "queue" }}
                label="Claims Queue"
                active={activeVerifierSection === "queue" || activeVerifierSection === "review"}
              />
              <NavLink
                to="/verifier-dashboard"
                search={{ section: "handovers" }}
                label="Handover Log"
                active={activeVerifierSection === "handovers"}
              />
              {!isStudent && <NavLink to="/browse" label="Browse" active={isBrowseActive} />}
            </>
          )}

          {isAdmin && (
            <>
              <NavLink
                to="/admin-dashboard"
                search={{ tab: "Overview" }}
                label="Dashboard"
                active={activeAdminTab === "Overview"}
              />

              <div className="relative">
                <button
                  type="button"
                  aria-expanded={adminMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setAdminMenuOpen((open) => !open);
                    setReportMenuOpen(false);
                    setProfileOpen(false);
                  }}
                  className={cn(
                    "relative inline-flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors",
                    isAdminManageActive
                      ? "bg-primary/10 font-bold text-primary after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                      : "font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  Manage
                  <ChevronDown
                    size={14}
                    className={cn("transition-transform", adminMenuOpen && "rotate-180")}
                  />
                </button>
                {adminMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-[calc(100%+10px)] z-50 w-52 rounded-lg border border-border bg-popover p-1.5 shadow-soft"
                  >
                    <Link
                      to="/admin-dashboard"
                      search={{ tab: "Users" }}
                      role="menuitem"
                      aria-current={activeAdminTab === "Users" ? "page" : undefined}
                      onClick={() => setAdminMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        activeAdminTab === "Users"
                          ? "bg-primary/10 font-bold text-primary"
                          : "font-medium text-foreground hover:bg-accent",
                      )}
                    >
                      <Users size={16} />
                      Manage Users
                    </Link>
                    <Link
                      to="/admin-dashboard"
                      search={{ tab: "Catalog" }}
                      role="menuitem"
                      aria-current={activeAdminTab === "Catalog" ? "page" : undefined}
                      onClick={() => setAdminMenuOpen(false)}
                      className={cn(
                        "mt-0.5 flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        activeAdminTab === "Catalog"
                          ? "bg-primary/10 font-bold text-primary"
                          : "font-medium text-foreground hover:bg-accent",
                      )}
                    >
                      <FolderKanban size={16} />
                      Manage Catalog
                    </Link>
                    <Link
                      to="/admin-dashboard"
                      search={{ tab: "Flagged" }}
                      role="menuitem"
                      aria-current={activeAdminTab === "Flagged" ? "page" : undefined}
                      onClick={() => setAdminMenuOpen(false)}
                      className={cn(
                        "mt-0.5 flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        activeAdminTab === "Flagged"
                          ? "bg-primary/10 font-bold text-primary"
                          : "font-medium text-foreground hover:bg-accent",
                      )}
                    >
                      <ShieldAlert size={16} />
                      Flagged
                    </Link>
                  </div>
                )}
              </div>

              {!isStudent && !isVerifier && (
                <NavLink to="/browse" label="Browse" active={isBrowseActive} />
              )}
            </>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <ControlTooltip
            content={unreadCount > 0 ? `${unreadCount} unread notifications` : "View notifications"}
          >
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={
                unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
              }
            >
              <Link to="/notifications">
                <Bell aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-campus-coral px-1 text-[10px] font-bold leading-none text-white ring-2 ring-card">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
          </ControlTooltip>

          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-border bg-background px-2.5"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label="Open profile menu"
              onClick={() => {
                setProfileOpen((open) => !open);
                setReportMenuOpen(false);
                setAdminMenuOpen(false);
              }}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                <UserRound size={14} />
              </span>
              <span className="max-w-[110px] truncate sm:max-w-[150px]">{displayName}</span>
              <ChevronDown size={14} className="shrink-0" />
            </Button>
            {profileOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-lg border border-border bg-popover p-3 shadow-soft"
              >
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
                    role="menuitem"
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent",
                      pathname === dashboardPath && "bg-primary/10 font-bold text-primary",
                    )}
                    onClick={() => setProfileOpen(false)}
                  >
                    <LayoutDashboard size={16} /> My Dashboard
                  </Link>
                )}
                {isStudent && (
                  <>
                    <Link
                      to="/my-reports"
                      role="menuitem"
                      className={cn(
                        "flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent",
                        pathname === "/my-reports" && "bg-primary/10 font-bold text-primary",
                      )}
                      onClick={() => setProfileOpen(false)}
                    >
                      <FileText size={16} /> My Reports
                    </Link>
                    <Link
                      to="/my-claims"
                      role="menuitem"
                      className={cn(
                        "flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent",
                        pathname === "/my-claims" && "bg-primary/10 font-bold text-primary",
                      )}
                      onClick={() => setProfileOpen(false)}
                    >
                      <ClipboardCheck size={16} /> My Claims
                    </Link>
                  </>
                )}
                <Link
                  to="/profile"
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent",
                    pathname === "/profile" && "bg-primary/10 font-bold text-primary",
                  )}
                  onClick={() => setProfileOpen(false)}
                >
                  <UserRound size={16} /> Profile
                </Link>
                {isStudent && (
                  <Link
                    to="/how-it-works"
                    role="menuitem"
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent",
                      pathname === "/how-it-works" && "bg-primary/10 font-bold text-primary",
                    )}
                    onClick={() => setProfileOpen(false)}
                  >
                    <CircleHelp size={16} /> Help &amp; guidance
                  </Link>
                )}
                <div className="my-2 border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={signingOut}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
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
            className="lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </Container>

      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-3 lg:hidden">
          <div className="mx-auto mb-3 flex max-w-7xl items-center justify-between gap-3 rounded-md bg-secondary/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {profile?.email || user?.email}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-campus-blue/10 px-2.5 py-0.5 text-[11px] font-bold text-campus-blue">
              {roleSummary}
            </span>
          </div>

          <nav className="mx-auto grid max-w-7xl gap-1" aria-label="Mobile navigation">
            {isStudent && (
              <>
                <MobileNavLink
                  to="/"
                  label="Home"
                  active={pathname === "/"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/browse"
                  label="Browse"
                  active={isBrowseActive}
                  onClick={() => setMobileOpen(false)}
                />
                <div className="my-1 rounded-md border border-border/70 bg-secondary/30 p-1.5">
                  <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Report Item
                  </p>
                  <MobileNavLink
                    to="/report-lost"
                    label="Report Lost Item"
                    active={pathname === "/report-lost"}
                    onClick={() => setMobileOpen(false)}
                  />
                  <MobileNavLink
                    to="/report-found"
                    label="Report Found Item"
                    active={pathname === "/report-found"}
                    onClick={() => setMobileOpen(false)}
                  />
                </div>
                <MobileNavLink
                  to="/my-reports"
                  label="My Reports"
                  active={pathname === "/my-reports"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/my-claims"
                  label="My Claims"
                  active={pathname === "/my-claims"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/notifications"
                  label="Notifications"
                  active={pathname === "/notifications"}
                  badgeCount={unreadCount}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/student-dashboard"
                  label="Student Dashboard"
                  active={pathname === "/student-dashboard"}
                  onClick={() => setMobileOpen(false)}
                />
              </>
            )}

            {isVerifier && (
              <>
                <MobileNavLink
                  to="/verifier-dashboard"
                  search={{ section: "queue" }}
                  label="Claims Queue"
                  active={activeVerifierSection === "queue" || activeVerifierSection === "review"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/verifier-dashboard"
                  search={{ section: "handovers" }}
                  label="Handover Log"
                  active={activeVerifierSection === "handovers"}
                  onClick={() => setMobileOpen(false)}
                />
                {!isStudent && (
                  <MobileNavLink
                    to="/browse"
                    label="Browse"
                    active={isBrowseActive}
                    onClick={() => setMobileOpen(false)}
                  />
                )}
              </>
            )}

            {isAdmin && (
              <>
                <MobileNavLink
                  to="/admin-dashboard"
                  search={{ tab: "Overview" }}
                  label="Dashboard"
                  active={activeAdminTab === "Overview"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/admin-dashboard"
                  search={{ tab: "Users" }}
                  label="Manage Users"
                  active={activeAdminTab === "Users"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/admin-dashboard"
                  search={{ tab: "Catalog" }}
                  label="Manage Catalog"
                  active={activeAdminTab === "Catalog"}
                  onClick={() => setMobileOpen(false)}
                />
                <MobileNavLink
                  to="/admin-dashboard"
                  search={{ tab: "Flagged" }}
                  label="Flagged"
                  active={activeAdminTab === "Flagged"}
                  onClick={() => setMobileOpen(false)}
                />
                {!isStudent && !isVerifier && (
                  <MobileNavLink
                    to="/browse"
                    label="Browse"
                    active={isBrowseActive}
                    onClick={() => setMobileOpen(false)}
                  />
                )}
              </>
            )}

            {!isStudent && (
              <MobileNavLink
                to="/notifications"
                label="Notifications"
                active={pathname === "/notifications"}
                badgeCount={unreadCount}
                onClick={() => setMobileOpen(false)}
              />
            )}

            <MobileNavLink
              to="/profile"
              label="Profile"
              active={pathname === "/profile"}
              onClick={() => setMobileOpen(false)}
            />

            <div className="my-1 border-t border-border" />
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

function NavLink({
  to,
  search,
  label,
  active,
  badgeCount,
}: {
  to: string;
  search?: Record<string, unknown>;
  label: string;
  active: boolean;
  badgeCount?: number;
}) {
  return (
    <Link
      to={to as "/"}
      search={search as never}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors",
        active
          ? "bg-primary/10 font-bold text-primary after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
          : "font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      {label}
      {typeof badgeCount === "number" && badgeCount > 0 && (
        <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-campus-coral px-1.5 text-[10px] font-bold leading-none text-white">
          {badgeCount > 99 ? "99+" : badgeCount}
        </span>
      )}
    </Link>
  );
}

function MobileNavLink({
  to,
  search,
  label,
  active,
  badgeCount,
  onClick,
}: {
  to: string;
  search?: Record<string, unknown>;
  label: string;
  active: boolean;
  badgeCount?: number;
  onClick: () => void;
}) {
  return (
    <Link
      to={to as "/"}
      search={search as never}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors",
        active
          ? "border-l-2 border-primary bg-primary/10 font-bold text-primary"
          : "font-semibold text-foreground hover:bg-secondary",
      )}
      onClick={onClick}
    >
      <span>{label}</span>
      {typeof badgeCount === "number" && badgeCount > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-campus-coral px-1.5 text-[11px] font-bold leading-none text-white">
          {badgeCount > 99 ? "99+" : badgeCount}
        </span>
      )}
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
              {!roles.includes("student") && (
                <Link to="/browse" className="hover:text-foreground">
                  Browse
                </Link>
              )}
            </>
          )}
          {roles.includes("admin") && (
            <>
              <Link
                to="/admin-dashboard"
                search={{ tab: "Overview" }}
                className="hover:text-foreground"
              >
                Dashboard
              </Link>
              <Link
                to="/admin-dashboard"
                search={{ tab: "Users" }}
                className="hover:text-foreground"
              >
                Manage Users
              </Link>
              <Link
                to="/admin-dashboard"
                search={{ tab: "Catalog" }}
                className="hover:text-foreground"
              >
                Manage Catalog
              </Link>
              <Link
                to="/admin-dashboard"
                search={{ tab: "Flagged" }}
                className="hover:text-foreground"
              >
                Flagged
              </Link>
              {!roles.includes("student") && !roles.includes("verifier") && (
                <Link to="/browse" className="hover:text-foreground">
                  Browse
                </Link>
              )}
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
      <section className="campus-hero relative overflow-hidden border-b border-border/70">
        <Container className="relative grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14 lg:py-20">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card/80 px-4 py-2 text-xs font-bold tracking-wide text-primary shadow-sm">
              <span className="size-2 rounded-full bg-primary" />
              A kinder, more connected campus
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-[3.65rem]">
              Lost something?
              <br />
              <span className="campus-hero-gradient">Let’s find its way home.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              The campus lost-and-found community that brings students, their belongings, and a little peace of mind back together.
            </p>
            <form
              onSubmit={search}
              className="campus-search mt-8 flex flex-col gap-2 rounded-2xl border border-border/80 bg-card p-2 sm:flex-row sm:items-center"
            >
              <label
                htmlFor="home-search-input"
                className="flex min-w-0 flex-1 items-center gap-3 px-3"
              >
                <Search size={19} className="shrink-0 text-primary" aria-hidden="true" />
                <span className="sr-only">Search lost and found items</span>
                <input
                  id="home-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  maxLength={80}
                  placeholder="Search keys, books, ID cards..."
                  className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/75"
                />
              </label>
              <Button type="submit" size="lg" className="h-12 w-full rounded-xl px-6 shadow-md shadow-primary/15 sm:w-auto">
                Find an item <ArrowRight size={17} aria-hidden="true" />
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <ReportItemAction label="Report lost or found" size="lg" fullWidth={false} />
              <span className="text-xs font-medium text-muted-foreground">Simple. Safe. Student-first.</span>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-campus-found" /> Verified claims</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-primary" /> Safer handovers</span>
              <span className="inline-flex items-center gap-2"><HeartHandshake size={15} className="text-primary" /> Community powered</span>
            </div>
          </div>

          <div className="campus-hero-visual relative mx-auto w-full max-w-[600px]">
            <div className="campus-hero-orbit absolute -right-8 -top-8 size-40 rounded-full" />
            <div className="campus-hero-photo relative overflow-hidden rounded-[2rem] border-[7px] border-card">
              <img
                src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=85"
                alt="University students spending time together on campus"
                className="h-[340px] w-full object-cover sm:h-[430px]"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.2_0.04_320/55%)] via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-7 sm:left-7">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Campus community</p>
                <p className="mt-2 max-w-sm font-display text-2xl font-extrabold leading-tight sm:text-3xl">Small acts of honesty make a big difference.</p>
              </div>
            </div>
            <div className="campus-float-card absolute -left-3 top-8 flex items-center gap-3 rounded-2xl border border-border/70 bg-card/95 p-3 shadow-xl backdrop-blur sm:-left-8 sm:p-4">
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><PackageSearch size={22} /></span>
              <span><strong className="block text-sm font-bold text-foreground">Lost & Found</strong><span className="text-xs text-muted-foreground">One helpful campus space</span></span>
            </div>
            <div className="campus-float-card absolute -bottom-5 right-3 flex items-center gap-3 rounded-2xl border border-border/70 bg-card/95 p-3 shadow-xl backdrop-blur sm:-right-5 sm:p-4">
              <span className="grid size-11 place-items-center rounded-xl bg-campus-found-soft text-campus-found"><BadgeCheck size={22} /></span>
              <span><strong className="block text-sm font-bold text-foreground">Safer returns</strong><span className="text-xs text-muted-foreground">Claims reviewed by campus teams</span></span>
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
        <div className="mt-10">
          <SectionTitle
            as="h2"
            eyebrow="Fresh from around campus"
            title="Recently reported"
            description="The latest items posted by students and campus teams."
            action={
              <Button asChild variant="outline">
                <Link to="/browse">
                  Browse all items <ArrowRight size={16} aria-hidden="true" />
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
      </Container>
    </>
  );
}

const BROWSE_PAGE_SIZE = 12;
const LIST_PAGE_SIZE = 10;

function BrowsePage({ searchParams }: { searchParams?: BrowseSearchParams | undefined }) {
  const { roles } = useAuth();
  const { categories, locations, setSearchQuery } = useCampusFind();
  const navigate = useNavigate();
  const isStudent = roles.includes("student");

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
        action={isStudent ? <ReportItemAction label="Report an item" size="sm" /> : undefined}
      />
      <div className="mb-4 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 shadow-soft sm:flex-row sm:items-center">
        <label
          htmlFor="browse-search-input"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md border border-input bg-background px-3"
        >
          <Search size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Search items by title or description</span>
          <input
            id="browse-search-input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value.slice(0, 80))}
            placeholder="Search by title or description..."
            className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/80"
            maxLength={80}
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => {
                setSearchInput("");
                setSearchQuery("");
                updateBrowseSearch({ q: undefined }, { resetPage: true, replace: true });
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </label>
        <div
          className="flex items-center justify-end gap-1 rounded-md bg-muted p-1"
          aria-label="Item layout"
        >
          <ControlTooltip content="Grid view">
            <Button
              variant={layout === "grid" ? "secondary" : "ghost"}
              size="icon"
              aria-label="Grid view"
              aria-pressed={layout === "grid"}
              onClick={() => setLayout("grid")}
            >
              <Grid2X2 size={17} aria-hidden="true" />
            </Button>
          </ControlTooltip>
          <ControlTooltip content="List view">
            <Button
              variant={layout === "list" ? "secondary" : "ghost"}
              size="icon"
              aria-label="List view"
              aria-pressed={layout === "list"}
              onClick={() => setLayout("list")}
            >
              <List size={17} aria-hidden="true" />
            </Button>
          </ControlTooltip>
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
        <ControlTooltip content="Reset all search terms, filters, and sort order">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasActiveFilters && !searchInput}
            onClick={clearFilters}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            Clear filters
          </Button>
        </ControlTooltip>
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
  const selectId = useId();
  return (
    <div className="block">
      <label htmlFor={selectId} className="sr-only">
        {ariaLabel}
      </label>
      <select
        id={selectId}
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
    </div>
  );
}

function DetailPage({ itemId }: { itemId?: string | undefined }) {
  const { user, roles, primaryRole } = useAuth();
  const navigate = useNavigate();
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

  useDocumentTitle(item ? `${item.title} | CampusFind` : "Item Details | CampusFind");

  const isStudent = roles.includes("student");
  const homeCrumbTo = getBrandHomePath(primaryRole);
  const homeCrumbLabel =
    primaryRole === "admin"
      ? "Admin Dashboard"
      : primaryRole === "verifier"
        ? "Claims Queue"
        : "Home";

  if (loading) {
    return (
      <Container className="py-8 sm:py-11">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            items={[
              { label: homeCrumbLabel, to: homeCrumbTo },
              { label: "Browse Items", to: "/browse" },
              { label: "Item Details" },
            ]}
          />
          <Button asChild variant="outline" size="sm">
            <Link to="/browse">
              <ArrowLeft size={16} />
              Back to Browse
            </Link>
          </Button>
        </div>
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
      <Container className="py-8 sm:py-11">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            items={[
              { label: homeCrumbLabel, to: homeCrumbTo },
              { label: "Browse Items", to: "/browse" },
              { label: "Item not found" },
            ]}
          />
          <Button asChild variant="outline" size="sm">
            <Link to="/browse">
              <ArrowLeft size={16} />
              Back to Browse
            </Link>
          </Button>
        </div>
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
        description: "A campus verifier will review your proof. Track updates in My Claims.",
        action: {
          label: "My Claims",
          onClick: () => void navigate({ to: "/my-claims" }),
        },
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: homeCrumbLabel, to: homeCrumbTo },
            { label: "Browse Items", to: "/browse" },
            { label: item.title },
          ]}
        />
        <Button asChild variant="outline" size="sm">
          <Link to="/browse">
            <ArrowLeft size={16} />
            Back to Browse
          </Link>
        </Button>
      </div>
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

            {!isReporter && item.type === "lost" && isStudent && (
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
          <SectionTitle as="h2" eyebrow="Same category" title="More items to check" />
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
              <strong className="text-foreground">{item.title}</strong> would know so a campus
              verifier can confirm the match.
            </p>
            <FormField
              label="Ownership proof"
              htmlFor="claim-proof-input"
              required
              hint="Include at least 10 characters (serial digits, contents, stickers, or markings)."
              counter={
                <span
                  className={cn(
                    "font-medium",
                    proofText.trim().length >= 10 ? "text-campus-found" : "text-muted-foreground",
                  )}
                >
                  {proofText.length} / 600
                  {proofText.trim().length < 10 ? " (min 10)" : ""}
                </span>
              }
              error={proofError}
            >
              <textarea
                id="claim-proof-input"
                value={proofText}
                onChange={(event) => {
                  setProofText(event.target.value.slice(0, 600));
                  setProofError("");
                }}
                rows={4}
                maxLength={600}
                aria-invalid={Boolean(proofError)}
                disabled={submittingClaim}
                placeholder="Describe unique marks, stickers, contents inside, or when and where you last had it..."
                className={getInputClass(Boolean(proofError))}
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
      toast.success("Report posted", {
        description: "Your report is now live. View it in My Reports or inspect the listing.",
        action: {
          label: "My Reports",
          onClick: () => void navigate({ to: "/my-reports" }),
        },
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
            Report posted
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold">
            Your report is on the board.
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            You can view it in My Reports anytime, edit details while it stays open, or browse other
            campus listings.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <Button asChild>
              <Link to="/my-reports">
                View in My Reports <ArrowRight size={16} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/items/$itemId" params={{ itemId: successId }}>
                Open item listing
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/browse">Browse items</Link>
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
          <p className="text-xs text-muted-foreground">
            Fields marked with <span className="font-bold text-destructive">*</span> are required.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Item name"
              htmlFor="report-title"
              required
              hint="3 to 100 characters"
              counter={<span className="text-muted-foreground">{values.title.length} / 100</span>}
              error={errors["title"]}
            >
              <input
                id="report-title"
                className={getInputClass(Boolean(errors["title"]))}
                value={values.title}
                aria-invalid={Boolean(errors["title"])}
                onChange={(event) => {
                  setValues((current) => ({ ...current, title: event.target.value.slice(0, 100) }));
                  setErrors((prev) => ({ ...prev, title: "" }));
                }}
                placeholder={
                  kind === "Lost"
                    ? "e.g. Silver MacBook Air 13-inch"
                    : "e.g. Blue Hydro Flask water bottle"
                }
                maxLength={100}
                disabled={submitting}
              />
            </FormField>
            <FormField
              label="Category"
              htmlFor="report-category"
              required
              error={errors["categoryId"]}
            >
              <select
                id="report-category"
                className={getInputClass(Boolean(errors["categoryId"]))}
                value={values.categoryId}
                aria-invalid={Boolean(errors["categoryId"])}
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
          <FormField
            label="Description"
            htmlFor="report-description"
            required
            hint="At least 10 characters — avoid sharing sensitive ID numbers."
            counter={
              <span
                className={cn(
                  values.description.trim().length >= 10
                    ? "text-campus-found"
                    : "text-muted-foreground",
                )}
              >
                {values.description.length} / 500
              </span>
            }
            error={errors["description"]}
          >
            <textarea
              id="report-description"
              className={getInputClass(Boolean(errors["description"]))}
              rows={4}
              value={values.description}
              aria-invalid={Boolean(errors["description"])}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  description: event.target.value.slice(0, 500),
                }));
                setErrors((prev) => ({ ...prev, description: "" }));
              }}
              placeholder={
                kind === "Lost"
                  ? "Describe color, brand, case, stickers, or unique marks so finders can spot it..."
                  : "Describe color, brand, or general appearance (keep one unique detail private to verify the owner)..."
              }
              maxLength={500}
              disabled={submitting}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={kind === "Lost" ? "When did you last see it?" : "When did you find it?"}
              htmlFor="report-date"
              required
              hint="Cannot be a future date"
              error={errors["date"]}
            >
              <input
                id="report-date"
                className={getInputClass(Boolean(errors["date"]))}
                type="date"
                max={today}
                value={values.date}
                aria-invalid={Boolean(errors["date"])}
                disabled={submitting}
                onChange={(event) => {
                  setValues((current) => ({ ...current, date: event.target.value }));
                  setErrors((prev) => ({ ...prev, date: "" }));
                }}
              />
            </FormField>
            <FormField
              label={kind === "Lost" ? "Where did you last see it?" : "Where did you find it?"}
              htmlFor="report-location"
              required
              error={errors["locationId"]}
            >
              <select
                id="report-location"
                className={getInputClass(Boolean(errors["locationId"]))}
                value={values.locationId}
                aria-invalid={Boolean(errors["locationId"])}
                disabled={submitting || catalogLoading}
                onChange={(event) => {
                  setValues((current) => ({ ...current, locationId: event.target.value }));
                  setErrors((prev) => ({ ...prev, locationId: "" }));
                }}
              >
                <option value="">
                  {catalogLoading ? "Loading locations..." : "Choose a campus location"}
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
            <FormField
              label="Where is the item being kept?"
              htmlFor="report-stored-at"
              required
              hint="Tell the owner which campus desk or office holds the item."
              error={errors["storedAt"]}
            >
              <input
                id="report-stored-at"
                className={getInputClass(Boolean(errors["storedAt"]))}
                value={values.storedAt}
                aria-invalid={Boolean(errors["storedAt"])}
                disabled={submitting}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    storedAt: event.target.value.slice(0, 120),
                  }));
                  setErrors((prev) => ({ ...prev, storedAt: "" }));
                }}
                maxLength={120}
                placeholder="e.g. Main Library help desk (1st floor)"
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

      toast.success("Report updated", {
        description: "Your changes are saved and live on the campus board.",
      });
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

      toast.success("Report deleted", {
        description: "The listing has been removed. You can post a new report anytime.",
      });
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
          <div className="space-y-3 md:hidden">
            {pagination.pageItems.map((item) => {
              const isOpen = item.status === "open";
              return (
                <div key={item.id} className={cn(cardSurfaceClass, "p-4")}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Link
                        className="font-display text-base font-bold text-foreground hover:text-primary"
                        to="/items/$itemId"
                        params={{ itemId: item.id }}
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.categoryName} · {item.locationName} · {formatDate(item.date_occurred)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <KindPill kind={item.type} />
                      <StatusPill status={item.status} />
                    </div>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    {isOpen ? (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openEdit(item)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="flex-1"
                          onClick={() => setDeletingItem(item)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    ) : (
                      <ControlTooltip content="Reports can only be edited or deleted while status is Open">
                        <span className="inline-block text-xs font-medium text-muted-foreground">
                          Locked ({formatItemStatus(item.status).toLowerCase()})
                        </span>
                      </ControlTooltip>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className={cn(tableWrapperClass, "hidden md:block")}>
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className={tableHeadClass}>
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
                              <Pencil size={14} aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeletingItem(item)}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
                        ) : (
                          <ControlTooltip content="Reports can only be edited or deleted while status is Open">
                            <span className="inline-block cursor-help text-xs text-muted-foreground">
                              Locked ({formatItemStatus(item.status).toLowerCase()})
                            </span>
                          </ControlTooltip>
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
              : "Post a lost or found report to get help from the campus community and track updates here."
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
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <Link to="/report-lost">Report lost item</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/report-found">Report found item</Link>
                </Button>
              </div>
            )
          }
        />
      )}

      {editingItem && (
        <Modal title="Edit report" onClose={() => !savingEdit && setEditingItem(null)}>
          <form className="space-y-4" onSubmit={saveEdit} noValidate>
            <FormField
              label="Item name"
              htmlFor="edit-report-title"
              required
              hint="3 to 100 characters"
              counter={
                <span className="text-muted-foreground">{editValues.title.length} / 100</span>
              }
              error={editErrors["title"]}
            >
              <input
                id="edit-report-title"
                className={getInputClass(Boolean(editErrors["title"]))}
                value={editValues.title}
                aria-invalid={Boolean(editErrors["title"])}
                placeholder="e.g. Blue Hydro Flask water bottle"
                onChange={(event) => {
                  setEditValues((curr) => ({ ...curr, title: event.target.value.slice(0, 100) }));
                  setEditErrors((prev) => ({ ...prev, title: "" }));
                }}
                maxLength={100}
                disabled={savingEdit}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Category"
                htmlFor="edit-report-category"
                required
                error={editErrors["categoryId"]}
              >
                <select
                  id="edit-report-category"
                  className={getInputClass(Boolean(editErrors["categoryId"]))}
                  value={editValues.categoryId}
                  aria-invalid={Boolean(editErrors["categoryId"])}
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
              <FormField
                label="Location"
                htmlFor="edit-report-location"
                required
                error={editErrors["locationId"]}
              >
                <select
                  id="edit-report-location"
                  className={getInputClass(Boolean(editErrors["locationId"]))}
                  value={editValues.locationId}
                  aria-invalid={Boolean(editErrors["locationId"])}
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
            <FormField
              label="Date"
              htmlFor="edit-report-date"
              required
              hint="Cannot be a future date"
              error={editErrors["date"]}
            >
              <input
                id="edit-report-date"
                type="date"
                max={today}
                className={getInputClass(Boolean(editErrors["date"]))}
                value={editValues.date}
                aria-invalid={Boolean(editErrors["date"])}
                disabled={savingEdit}
                onChange={(event) => {
                  setEditValues((curr) => ({ ...curr, date: event.target.value }));
                  setEditErrors((prev) => ({ ...prev, date: "" }));
                }}
              />
            </FormField>
            {editingItem.type === "found" && (
              <FormField
                label="Where is the item being kept?"
                htmlFor="edit-report-stored-at"
                required
                error={editErrors["storedAt"]}
              >
                <input
                  id="edit-report-stored-at"
                  className={getInputClass(Boolean(editErrors["storedAt"]))}
                  value={editValues.storedAt}
                  aria-invalid={Boolean(editErrors["storedAt"])}
                  placeholder="e.g. Library help desk"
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
            <FormField
              label="Description"
              htmlFor="edit-report-description"
              required
              hint="At least 10 characters"
              counter={
                <span className="text-muted-foreground">{editValues.description.length} / 500</span>
              }
              error={editErrors["description"]}
            >
              <textarea
                id="edit-report-description"
                rows={3}
                className={getInputClass(Boolean(editErrors["description"]))}
                value={editValues.description}
                aria-invalid={Boolean(editErrors["description"])}
                placeholder="Describe unique color, brand, or visible details..."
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

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="Delete this report?"
        description="This permanently removes the listing from the campus board. This action cannot be undone."
        details={
          deletingItem ? (
            <div>
              <p className="font-semibold">{deletingItem.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {deletingItem.categoryName} · {deletingItem.locationName}
              </p>
            </div>
          ) : undefined
        }
        confirmLabel={deleting ? "Deleting..." : "Delete report"}
        variant="destructive"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletingItem(null)}
      />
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
  const [claimStatusFilter, setClaimStatusFilter] = useState<"all" | ClaimStatusDb>("all");
  const [loading, setLoading] = useState(true);

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "there";

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const [userReports, userClaims] = await Promise.all([
          fetchItems({ reportedBy: user.id }),
          fetchClaimsForUser(user.id),
        ]);
        setReports(userReports);
        setMyClaims(userClaims);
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
        eyebrow={`Good to see you, ${firstName}`}
        title="Student dashboard"
        description="A quick summary of your open reports, claims, and returned items."
        action={<ReportItemAction label="Report an item" fullWidth />}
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
            as="h2"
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
            <>
              <div className="space-y-3 md:hidden">
                {myOpenReports.slice(0, 5).map((item) => (
                  <div key={item.id} className={cn(cardSurfaceClass, "p-4")}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <Link
                          className="font-semibold text-foreground hover:text-primary"
                          to="/items/$itemId"
                          params={{ itemId: item.id }}
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.categoryName} · {item.locationName} ·{" "}
                          {formatDate(item.date_occurred)}
                        </p>
                      </div>
                      <StatusPill status={item.status} />
                    </div>
                  </div>
                ))}
              </div>
              <div className={cn(tableWrapperClass, "hidden md:block")}>
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className={tableHeadClass}>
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
            </>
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
            as="h2"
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
          as="h2"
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
          <ControlTooltip content="Mark every unread notification as read">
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
          </ControlTooltip>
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
          title={filter === "Unread" ? "No unread notifications" : "No notifications yet"}
          text={
            filter === "Unread" && notifications.length > 0
              ? "Switch to All to review your earlier claim and handover updates."
              : "Updates about your submitted claims and campus handovers will appear here automatically."
          }
          action={
            filter === "Unread" && notifications.length > 0 ? (
              <Button variant="outline" onClick={() => setFilter("All")}>
                Show all notifications
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/browse">Browse campus items</Link>
              </Button>
            )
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
            <FormField label="Your name" htmlFor="help-name" required error={errors["name"]}>
              <input
                id="help-name"
                className={getInputClass(Boolean(errors["name"]))}
                placeholder="e.g. Amara Khan"
                value={values.name}
                onChange={(event) => {
                  setValues((current) => ({ ...current, name: event.target.value.slice(0, 80) }));
                  setErrors((prev) => ({ ...prev, name: "" }));
                }}
                maxLength={80}
              />
            </FormField>
            <FormField label="Email" htmlFor="help-email" required error={errors["email"]}>
              <input
                id="help-email"
                className={getInputClass(Boolean(errors["email"]))}
                type="email"
                placeholder="name@example.com"
                value={values.email}
                onChange={(event) => {
                  setValues((current) => ({ ...current, email: event.target.value.slice(0, 254) }));
                  setErrors((prev) => ({ ...prev, email: "" }));
                }}
                maxLength={254}
              />
            </FormField>
            <FormField
              label="How can we help?"
              htmlFor="help-message"
              required
              error={errors["message"]}
            >
              <textarea
                id="help-message"
                className={getInputClass(Boolean(errors["message"]))}
                rows={4}
                placeholder="Describe your question or issue..."
                value={values.message}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    message: event.target.value.slice(0, 800),
                  }));
                  setErrors((prev) => ({ ...prev, message: "" }));
                }}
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
      toast.success("Profile saved", {
        description: "Your campus contact details have been updated.",
      });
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
          <FormField label="Full name" htmlFor="profile-name" required error={errors["name"]}>
            <input
              id="profile-name"
              className={getInputClass(Boolean(errors["name"]))}
              placeholder="e.g. Amara Khan"
              value={values.name}
              onChange={(event) => {
                setValues((current) => ({ ...current, name: event.target.value.slice(0, 80) }));
                setErrors((prev) => ({ ...prev, name: "" }));
              }}
              maxLength={80}
              disabled={saving}
            />
          </FormField>
          <FormField label="Email" htmlFor="profile-email" required error={errors["email"]}>
            <input
              id="profile-email"
              className={cn(inputClass, "cursor-not-allowed bg-muted/60 text-muted-foreground")}
              type="email"
              value={values.email}
              readOnly
              disabled
              maxLength={254}
            />
          </FormField>
          <FormField
            label="Department"
            htmlFor="profile-department"
            required
            error={errors["department"]}
          >
            <input
              id="profile-department"
              className={getInputClass(Boolean(errors["department"]))}
              value={values.department}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  department: event.target.value.slice(0, 80),
                }));
                setErrors((prev) => ({ ...prev, department: "" }));
              }}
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
  browse: ["student", "verifier", "admin"],
  detail: ["student", "verifier", "admin"],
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

const pageTitleByScreen: Partial<Record<Screen, string>> = {
  home: "Home | CampusFind",
  browse: "Browse Items | CampusFind",
  lost: "Report Lost Item | CampusFind",
  found: "Report Found Item | CampusFind",
  student: "Student Dashboard | CampusFind",
  "my-reports": "My Reports | CampusFind",
  "my-claims": "My Claims | CampusFind",
  notifications: "Notifications | CampusFind",
  how: "How It Works | CampusFind",
  help: "Contact & Help | CampusFind",
  profile: "Profile | CampusFind",
};

function AccessDeniedPage() {
  useDocumentTitle("Access Denied | CampusFind");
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
  const routerLocation = useRouterState({ select: (state) => state.location });

  const requestedPath = useMemo(() => {
    const rawHash = routerLocation.hash
      ? routerLocation.hash.startsWith("#")
        ? routerLocation.hash
        : `#${routerLocation.hash}`
      : "";
    return sanitizeRedirectPath(
      `${routerLocation.pathname}${routerLocation.searchStr ?? ""}${rawHash}`,
    );
  }, [routerLocation.pathname, routerLocation.searchStr, routerLocation.hash]);

  const allowedRoles = allowedRolesByScreen[page];
  const hasAccess = allowedRoles.some((role) => roles.includes(role));
  const staticTitle = pageTitleByScreen[page];

  useEffect(() => {
    if (!loading && !session) {
      void navigate({
        to: "/sign-in",
        search: requestedPath && requestedPath !== "/" ? { redirect: requestedPath } : {},
        replace: true,
      });
    }
  }, [loading, session, requestedPath, navigate]);

  useEffect(() => {
    if (!loading && session && hasAccess && staticTitle && typeof document !== "undefined") {
      document.title = staticTitle;
    }
  }, [loading, session, hasAccess, staticTitle]);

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
