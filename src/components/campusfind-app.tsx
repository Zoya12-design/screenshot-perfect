import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  ChartNoAxesCombined,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  CreditCard,
  FileText,
  Flag,
  Grid2X2,
  HandHeart,
  ImagePlus,
  KeyRound,
  Laptop,
  LayoutDashboard,
  List,
  Mail,
  MapPin,
  Menu,
  PackageSearch,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  UserRound,
  Users,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useCampusFind, type CampusRole, type ClaimStatus } from "@/components/campusfind-context";
import {
  campusLocations,
  itemCategories,
  itemStatuses,
  makeReportSchema,
  type CampusItem,
  type ItemCategory,
  type ItemKind,
  type ItemStatus,
} from "@/lib/campusfind-data";
import { cn } from "@/lib/utils";

type Screen =
  | "home"
  | "browse"
  | "detail"
  | "lost"
  | "found"
  | "student"
  | "notifications"
  | "verifier"
  | "admin"
  | "how"
  | "help"
  | "profile";

const categoryIcons: Record<ItemCategory, LucideIcon> = {
  "ID Card": CreditCard,
  Electronics: Laptop,
  Books: BookOpen,
  Keys: KeyRound,
  Bags: ShoppingBag,
  Clothing: Shirt,
  Accessories: Sparkles,
};

const categoryTones: Record<ItemCategory, string> = {
  "ID Card": "bg-campus-blue/10 text-campus-blue",
  Electronics: "bg-campus-teal/10 text-campus-teal",
  Books: "bg-campus-yellow/15 text-foreground",
  Keys: "bg-campus-coral/10 text-campus-coral",
  Bags: "bg-campus-found-soft text-campus-found",
  Clothing: "bg-campus-lost-soft text-campus-lost",
  Accessories: "bg-secondary text-secondary-foreground",
};

const claimProofSchema = z.object({
  itemDetail: z
    .string()
    .trim()
    .min(5, "Share a detail only the owner would know.")
    .max(160, "Keep this under 160 characters."),
  ownershipDetail: z
    .string()
    .trim()
    .min(5, "Tell us when or where you last had it.")
    .max(160, "Keep this under 160 characters."),
});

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

function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>
  );
}

function Header() {
  const { role, setRole, notifications } = useCampusFind();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const dashboardPath =
    role === "Student"
      ? "/student-dashboard"
      : role === "Verifier"
        ? "/verifier-dashboard"
        : "/admin-dashboard";
  const roleOptions: CampusRole[] = ["Student", "Verifier", "Admin"];

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur-md">
      <Container className="flex h-[72px] items-center justify-between gap-3">
        <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="CampusFind home">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <PackageSearch size={21} />
          </span>
          <span className="font-display text-lg font-extrabold text-foreground">CampusFind</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/browse">Browse</NavLink>
          <NavLink to="/report-lost">Report lost</NavLink>
          <NavLink to="/report-found">Report found</NavLink>
        </nav>

        <div className="flex items-center gap-1.5">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative"
            aria-label="Notifications"
            title="Notifications"
          >
            <Link to="/notifications">
              <Bell />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-campus-coral ring-2 ring-card" />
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
              <span className="hidden lg:inline">{role}</span>
              <ChevronDown size={14} />
            </Button>
            {profileOpen && (
              <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-lg border border-border bg-popover p-3 shadow-soft">
                <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  View as
                </p>
                <div
                  className="grid grid-cols-3 gap-1"
                  role="group"
                  aria-label="Choose a demo role"
                >
                  {roleOptions.map((option) => (
                    <Button
                      key={option}
                      variant={role === option ? "secondary" : "ghost"}
                      size="sm"
                      className="px-2"
                      aria-pressed={role === option}
                      onClick={() => setRole(option)}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
                <div className="my-2 border-t border-border" />
                <Link
                  to={dashboardPath}
                  className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                  onClick={() => setProfileOpen(false)}
                >
                  <LayoutDashboard size={16} /> My dashboard
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                  onClick={() => setProfileOpen(false)}
                >
                  <UserRound size={16} /> Profile
                </Link>
                <Link
                  to="/how-it-works"
                  className="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium hover:bg-accent"
                  onClick={() => setProfileOpen(false)}
                >
                  <CircleHelp size={16} /> Help &amp; guidance
                </Link>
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
          <nav className="mx-auto grid max-w-7xl gap-1" aria-label="Mobile navigation">
            <MobileNavLink to="/" onClick={() => setMobileOpen(false)}>
              Home
            </MobileNavLink>
            <MobileNavLink to="/browse" onClick={() => setMobileOpen(false)}>
              Browse items
            </MobileNavLink>
            <MobileNavLink to="/report-lost" onClick={() => setMobileOpen(false)}>
              Report lost
            </MobileNavLink>
            <MobileNavLink to="/report-found" onClick={() => setMobileOpen(false)}>
              Report found
            </MobileNavLink>
            <MobileNavLink to={dashboardPath} onClick={() => setMobileOpen(false)}>
              {role} dashboard
            </MobileNavLink>
            <MobileNavLink to="/profile" onClick={() => setMobileOpen(false)}>
              Profile
            </MobileNavLink>
          </nav>
        </div>
      )}
    </header>
  );
}

function NavLink({
  to,
  children,
}: {
  to: "/" | "/browse" | "/report-lost" | "/report-found";
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {children}
    </Link>
  );
}

function MobileNavLink({
  to,
  children,
  onClick,
}: {
  to: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Link
      to={to as "/"}
      className="rounded-md px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary"
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <Container className="flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/" className="flex items-center gap-2 font-display font-bold">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <PackageSearch size={17} />
          </span>
          CampusFind
        </Link>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <Link to="/how-it-works" className="hover:text-foreground">
            How it works
          </Link>
          <Link to="/help" className="hover:text-foreground">
            Contact &amp; help
          </Link>
          <Link to="/browse" className="hover:text-foreground">
            Browse items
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

function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function StatusPill({ status }: { status: ItemStatus | ClaimStatus }) {
  const styles: Record<string, string> = {
    Open: "bg-muted text-muted-foreground",
    Matched: "bg-campus-blue/10 text-campus-blue",
    Claimed: "bg-campus-yellow/20 text-foreground",
    Returned: "bg-campus-found-soft text-campus-found",
    "In review": "bg-campus-yellow/20 text-foreground",
    Approved: "bg-campus-found-soft text-campus-found",
    Rejected: "bg-campus-lost-soft text-campus-lost",
    "Handed over": "bg-campus-found-soft text-campus-found",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
        styles[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}

function KindPill({ kind }: { kind: ItemKind }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-[11px] font-bold",
        kind === "Lost"
          ? "bg-campus-lost-soft text-campus-lost"
          : "bg-campus-found-soft text-campus-found",
      )}
    >
      {kind}
    </span>
  );
}

function PhotoPlaceholder({
  category,
  large = false,
}: {
  category: ItemCategory;
  large?: boolean;
}) {
  const Icon = categoryIcons[category];
  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden bg-secondary",
        large ? "aspect-[1.25/1] rounded-lg sm:aspect-[1.45/1]" : "aspect-[1.45/1] rounded-t-lg",
      )}
      role="img"
      aria-label={`${category} photo placeholder`}
    >
      <div
        className={cn(
          "absolute -right-7 -top-8 size-32 rounded-full opacity-50",
          categoryTones[category].split(" ")[0],
        )}
      />
      <div
        className={cn(
          "relative grid place-items-center rounded-xl",
          large ? "size-24" : "size-16",
          categoryTones[category],
        )}
      >
        <Icon size={large ? 42 : 29} strokeWidth={1.6} />
      </div>
      {large && (
        <span className="absolute bottom-3 left-3 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          Item photo
        </span>
      )}
    </div>
  );
}

function ItemCard({ item, layout = "grid" }: { item: CampusItem; layout?: "grid" | "list" }) {
  return (
    <Link
      to="/items/$itemId"
      params={{ itemId: item.id }}
      className={cn(
        "group block overflow-hidden rounded-lg border border-border bg-card shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary/40",
        layout === "list" && "sm:flex sm:items-stretch",
      )}
    >
      <div className={cn(layout === "list" && "sm:w-52 sm:shrink-0")}>
        <PhotoPlaceholder category={item.category} />
      </div>
      <div className="min-w-0 flex-1 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <KindPill kind={item.kind} />
          <StatusPill status={item.status} />
        </div>
        <h3 className="font-display text-base font-bold text-foreground group-hover:text-primary">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
          {item.description}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin size={14} />
            {item.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={14} />
            {formatDate(item.date)}
          </span>
        </div>
      </div>
      <div className="hidden items-center pr-5 text-muted-foreground sm:flex">
        <ChevronRight size={18} />
      </div>
    </Link>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  tone = "teal",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  note: string;
  tone?: "teal" | "blue" | "coral" | "green";
}) {
  const toneClass = {
    teal: "bg-campus-teal/10 text-campus-teal",
    blue: "bg-campus-blue/10 text-campus-blue",
    coral: "bg-campus-coral/10 text-campus-coral",
    green: "bg-campus-found-soft text-campus-found",
  }[tone];
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-soft sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-foreground">{value}</p>
        </div>
        <span className={cn("grid size-10 place-items-center rounded-md", toneClass)}>
          <Icon size={20} />
        </span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/70 px-6 py-10 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-secondary text-primary">
        <PackageSearch size={23} />
      </span>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function PageIntro({
  label,
  title,
  description,
  children,
}: {
  label: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <Container className="py-8 sm:py-11">
      <div className="mb-7 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-primary">{label}</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            {description}
          </p>
        </div>
        {children}
      </div>
    </Container>
  );
}

function HomePage() {
  const { items, setSearchQuery } = useCampusFind();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const active = items.filter((item) => item.status !== "Returned").length;
  const returned = items.filter((item) => item.status === "Returned").length;
  const recent = [...items].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchQuery(query.trim());
    void navigate({ to: "/browse" });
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
            value={items.length}
            note="Across the campus community"
            tone="blue"
          />
          <StatCard
            icon={CheckCircle2}
            label="Returned"
            value={returned}
            note="Back with their owners"
            tone="green"
          />
          <StatCard
            icon={Clock3}
            label="Still active"
            value={active}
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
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

function BrowsePage() {
  const { items, searchQuery, setSearchQuery } = useCampusFind();
  const [kind, setKind] = useState("All types");
  const [category, setCategory] = useState("All categories");
  const [location, setLocation] = useState("All locations");
  const [status, setStatus] = useState("All statuses");
  const [dateRange, setDateRange] = useState("Any time");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 350);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const cutoff = dateRange === "Past week" ? 7 : dateRange === "Past month" ? 30 : 0;
    return [...items]
      .filter(
        (item) =>
          !query ||
          `${item.title} ${item.description} ${item.location} ${item.category}`
            .toLowerCase()
            .includes(query),
      )
      .filter((item) => kind === "All types" || item.kind === kind)
      .filter((item) => category === "All categories" || item.category === category)
      .filter((item) => location === "All locations" || item.location === location)
      .filter((item) => status === "All statuses" || item.status === status)
      .filter(
        (item) =>
          !cutoff || Date.now() - new Date(`${item.date}T00:00:00`).getTime() <= cutoff * 86400000,
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [items, searchQuery, kind, category, location, status, dateRange]);

  function clearFilters() {
    setSearchQuery("");
    setKind("All types");
    setCategory("All categories");
    setLocation("All locations");
    setStatus("All statuses");
    setDateRange("Any time");
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Campus lost & found"
        title="Browse items"
        description="Search recent reports and narrow down the details you remember."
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
      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 shadow-soft sm:flex-row sm:items-center">
        <label className="flex min-w-0 flex-1 items-center gap-3 rounded-md border border-input bg-background px-3">
          <Search size={18} className="shrink-0 text-muted-foreground" />
          <span className="sr-only">Search items</span>
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value.slice(0, 80))}
            placeholder="Search title, details, or location"
            className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            maxLength={80}
          />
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
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <FilterSelect
          ariaLabel="Filter by type"
          value={kind}
          onChange={setKind}
          options={["All types", "Lost", "Found"]}
        />
        <FilterSelect
          ariaLabel="Filter by category"
          value={category}
          onChange={setCategory}
          options={["All categories", ...itemCategories]}
        />
        <FilterSelect
          ariaLabel="Filter by location"
          value={location}
          onChange={setLocation}
          options={["All locations", ...campusLocations]}
        />
        <FilterSelect
          ariaLabel="Filter by status"
          value={status}
          onChange={setStatus}
          options={["All statuses", ...itemStatuses]}
        />
        <FilterSelect
          ariaLabel="Filter by date"
          value={dateRange}
          onChange={setDateRange}
          options={["Any time", "Past week", "Past month"]}
        />
      </div>
      <div className="mb-4 flex items-center justify-between text-sm">
        <p className="font-semibold">
          {filtered.length} {filtered.length === 1 ? "item" : "items"}
        </p>
        <Button variant="ghost" size="sm" onClick={clearFilters}>
          <SlidersHorizontal size={15} />
          Clear filters
        </Button>
      </div>
      {loading ? (
        <div
          className={cn(
            "grid gap-4",
            layout === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1",
          )}
        >
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <div key={key} className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="aspect-[1.45/1] animate-pulse bg-muted" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length ? (
        <div
          className={cn(
            "grid gap-4",
            layout === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1",
          )}
        >
          {filtered.map((item) => (
            <ItemCard key={item.id} item={item} layout={layout} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No items match those filters"
          text="Try a different search or clear a filter to see more reports."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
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
  options: readonly string[];
}) {
  return (
    <label className="sr-only">
      {ariaLabel}
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function DetailPage({ itemId }: { itemId?: string | undefined }) {
  const { items, submitClaim } = useCampusFind();
  const item = items.find((entry) => entry.id === itemId);
  const navigate = useNavigate();
  const [claimOpen, setClaimOpen] = useState(false);
  const [proof, setProof] = useState({ itemDetail: "", ownershipDetail: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const suggested = items
    .filter((entry) => entry.id !== item?.id && entry.category === item?.category)
    .slice(0, 3);

  if (!item)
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
  const activeItem = item;

  function handleClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = claimProofSchema.safeParse(proof);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string") nextErrors[key] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }
    submitClaim(activeItem, `${result.data.itemDetail} ${result.data.ownershipDetail}`);
    toast.success("Claim sent for review", {
      description: "A campus verifier will check the details.",
    });
    setClaimOpen(false);
    void navigate({ to: "/student-dashboard" });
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
          <PhotoPlaceholder category={item.category} large />
          <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-bold">About this item</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{item.description}</p>
            <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <DetailFact icon={Tag} label="Category" value={item.category} />
              <DetailFact icon={MapPin} label="Last seen" value={item.location} />
              <DetailFact icon={CalendarDays} label="Date" value={formatDate(item.date)} />
              {item.keptAt && (
                <DetailFact icon={ShieldCheck} label="Currently kept at" value={item.keptAt} />
              )}
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <div className="rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <KindPill kind={item.kind} />
              <StatusPill status={item.status} />
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">
              {item.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Reported {formatDate(item.date)} near {item.location}
            </p>
            {item.kind === "Found" && item.status !== "Returned" ? (
              <Button
                className="mt-6 w-full"
                size="lg"
                disabled={item.status === "Claimed"}
                onClick={() => setClaimOpen(true)}
              >
                {item.status === "Claimed" ? "Claim under review" : "Claim this item"}
                <ArrowRight size={17} />
              </Button>
            ) : (
              <Button asChild className="mt-6 w-full" size="lg">
                <Link to="/report-lost">
                  <Plus size={17} />
                  Report a similar item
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
                detail={`Added ${formatDate(item.date)}`}
              />
              <TimelineRow
                active={item.status !== "Open"}
                icon={item.status === "Returned" ? HandHeart : BadgeCheck}
                title={
                  item.status === "Open"
                    ? "Waiting for a match"
                    : item.status === "Returned"
                      ? "Returned to its owner"
                      : `${item.status} update`
                }
                detail={
                  item.status === "Open"
                    ? "We’ll let you know when something changes."
                    : "This report has an update from the campus team."
                }
              />
              <TimelineRow
                active={item.status === "Returned"}
                icon={HandHeart}
                title="Handoff complete"
                detail={
                  item.status === "Returned"
                    ? "The item is back with its owner."
                    : "A verifier will help coordinate pickup."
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
        <Modal title="Tell us why it’s yours" onClose={() => setClaimOpen(false)}>
          <form className="space-y-4" onSubmit={handleClaim} noValidate>
            <p className="text-sm leading-6 text-muted-foreground">
              A couple of details help the campus team verify your claim for{" "}
              <strong className="text-foreground">{item.title}</strong>.
            </p>
            <FormField label="What detail identifies this item?" error={errors["itemDetail"]}>
              <textarea
                value={proof.itemDetail}
                onChange={(event) =>
                  setProof((current) => ({
                    ...current,
                    itemDetail: event.target.value.slice(0, 160),
                  }))
                }
                rows={3}
                maxLength={160}
                className={inputClass}
              />
            </FormField>
            <FormField
              label="When or where did you last have it?"
              error={errors["ownershipDetail"]}
            >
              <textarea
                value={proof.ownershipDetail}
                onChange={(event) =>
                  setProof((current) => ({
                    ...current,
                    ownershipDetail: event.target.value.slice(0, 160),
                  }))
                }
                rows={3}
                maxLength={160}
                className={inputClass}
              />
            </FormField>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setClaimOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                Send claim <ArrowRight size={16} />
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

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:ring-2 focus:ring-ring";

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold">{label}</label>
      {children}
      {error && (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-foreground/35 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="my-auto w-full max-w-lg rounded-lg border border-border bg-card p-5 shadow-soft sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <Button variant="ghost" size="icon" aria-label="Close dialog" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ReportPage({ kind }: { kind: ItemKind }) {
  const { addItem } = useCampusFind();
  const navigate = useNavigate();
  const [successId, setSuccessId] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState({
    title: "",
    category: "" as string,
    description: "",
    date: "",
    location: "" as string,
    contact: "",
    keptAt: "",
  });
  const today = new Date().toISOString().slice(0, 10);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = makeReportSchema(today).safeParse(values);
    const nextErrors: Record<string, string> = {};
    if (!parsed.success)
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (typeof key === "string") nextErrors[key] = issue.message;
      });
    if (kind === "Found" && values.keptAt.trim().length < 2)
      nextErrors["keptAt"] = "Tell us where the item is being kept.";
    if (Object.keys(nextErrors).length > 0 || !parsed.success) {
      setErrors(nextErrors);
      return;
    }
    const data = parsed.data;
    const id = addItem({
      title: data.title,
      category: data.category,
      kind,
      location: data.location,
      date: data.date,
      status: "Open",
      description: data.description,
      ...(kind === "Found" && data.keptAt ? { keptAt: data.keptAt } : {}),
    });
    setSuccessId(id);
    toast.success(kind === "Lost" ? "Lost item reported" : "Found item reported", {
      description: "Your report is now on the campus board.",
    });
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
            <Button variant="outline" onClick={() => void navigate({ to: "/" })}>
              Back home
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
                onChange={(event) =>
                  setValues((current) => ({ ...current, title: event.target.value.slice(0, 80) }))
                }
                placeholder="e.g. Blue water bottle"
                maxLength={80}
              />
            </FormField>
            <FormField label="Category" error={errors["category"]}>
              <select
                className={inputClass}
                value={values.category}
                onChange={(event) =>
                  setValues((current) => ({ ...current, category: event.target.value }))
                }
              >
                <option value="">Choose a category</option>
                {itemCategories.map((entry) => (
                  <option key={entry}>{entry}</option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Description" error={errors["description"]}>
            <textarea
              className={inputClass}
              rows={4}
              value={values.description}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  description: event.target.value.slice(0, 500),
                }))
              }
              placeholder="Color, marks, brand, or anything else that stands out..."
              maxLength={500}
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
                onChange={(event) =>
                  setValues((current) => ({ ...current, date: event.target.value }))
                }
              />
            </FormField>
            <FormField
              label={kind === "Lost" ? "Where did you last see it?" : "Where did you find it?"}
              error={errors["location"]}
            >
              <select
                className={inputClass}
                value={values.location}
                onChange={(event) =>
                  setValues((current) => ({ ...current, location: event.target.value }))
                }
              >
                <option value="">Choose a location</option>
                {campusLocations.map((entry) => (
                  <option key={entry}>{entry}</option>
                ))}
              </select>
            </FormField>
          </div>
          {kind === "Found" && (
            <FormField label="Where is the item being kept?" error={errors["keptAt"]}>
              <input
                className={inputClass}
                value={values.keptAt}
                onChange={(event) =>
                  setValues((current) => ({ ...current, keptAt: event.target.value.slice(0, 100) }))
                }
                maxLength={100}
                placeholder="e.g. Library help desk"
              />
            </FormField>
          )}
          <FormField label="Preferred contact" error={errors["contact"]}>
            <input
              className={inputClass}
              value={values.contact}
              onChange={(event) =>
                setValues((current) => ({ ...current, contact: event.target.value.slice(0, 100) }))
              }
              maxLength={100}
              placeholder="Campus email or another way to reach you"
            />
          </FormField>
          <div className="border-t border-border pt-5">
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              Post report <ArrowRight size={17} />
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Your contact details are only shared with the campus team.
            </p>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-2 font-display font-bold">
              <ImagePlus size={18} className="text-primary" />
              Add a photo
            </div>
            <div className="mt-4 grid min-h-44 place-items-center overflow-hidden rounded-md border border-dashed border-border bg-muted/50">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected item preview"
                  className="h-44 w-full object-contain"
                />
              ) : (
                <label className="flex cursor-pointer flex-col items-center gap-2 p-5 text-center text-sm text-muted-foreground">
                  <Camera size={24} className="text-primary" />
                  <span className="font-semibold text-foreground">Choose a photo</span>
                  <span className="text-xs">JPG, PNG, or WEBP</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file && file.size <= 5_000_000) setPreviewUrl(URL.createObjectURL(file));
                      else if (file) toast.error("Choose an image under 5 MB.");
                    }}
                  />
                </label>
              )}
            </div>
            {previewUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => setPreviewUrl("")}
              >
                Remove photo
              </Button>
            )}
          </div>
          <div className="rounded-lg border border-border bg-secondary/60 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck size={19} className="mt-0.5 shrink-0 text-primary" />
              <div>
                <h3 className="text-sm font-bold">A safe handoff</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  A campus verifier will help review claims and coordinate pickup at a staffed
                  location.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </Container>
  );
}

function StudentDashboard() {
  const { items, claims } = useCampusFind();
  const reports = items.filter((item) => item.kind === "Lost").slice(0, 3);
  const myClaims = claims.filter((claim) => claim.claimant === "You");
  const matches = items.filter((item) => item.status === "Matched").slice(0, 2);
  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Your space"
        title="Good to see you, Alex"
        description="Keep track of your reports, claims, and possible matches."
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
          label="My reports"
          value={reports.length}
          note="Items you’ve reported lost"
          tone="blue"
        />
        <StatCard
          icon={ClipboardCheck}
          label="Claims in review"
          value={myClaims.filter((claim) => claim.status === "In review").length}
          note="We’ll update you when reviewed"
          tone="coral"
        />
        <StatCard
          icon={Sparkles}
          label="Possible matches"
          value={matches.length}
          note="Worth taking a closer look"
          tone="teal"
        />
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <SectionTitle
            title="My reports"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/browse">
                  View board <ArrowRight size={15} />
                </Link>
              </Button>
            }
          />
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-soft">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Reported</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reports.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <Link
                        className="font-semibold hover:text-primary"
                        to="/items/$itemId"
                        params={{ itemId: item.id }}
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">{item.category}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{item.location}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(item.date)}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <SectionTitle title="My claims" />
          <div className="space-y-3">
            {myClaims.length ? (
              myClaims.map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-lg border border-border bg-card p-4 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{claim.itemTitle}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Submitted {claim.submittedAt}
                      </p>
                    </div>
                    <StatusPill status={claim.status} />
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No claims yet"
                text="When you recognize a found item, share a detail to verify it."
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
          eyebrow="Worth a look"
          title="Suggested matches"
          description="Items with open claims or recent activity across the campus."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {matches.map((item) => (
            <ItemCard key={item.id} item={item} layout="list" />
          ))}
        </div>
      </section>
    </Container>
  );
}

function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useCampusFind();
  const [filter, setFilter] = useState<"All" | "Unread">("All");
  const entries = notifications.filter((notification) => filter === "All" || !notification.read);
  function openNotice(id: string) {
    markNotificationRead(id);
    toast("Notification marked as read");
  }
  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Updates"
        title="Notifications"
        description="A quick look at what’s happening with your reports and claims."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              markAllNotificationsRead();
              toast.success("All caught up");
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
        {(["All", "Unread"] as const).map((value) => (
          <Button
            key={value}
            role="tab"
            aria-selected={filter === value}
            variant={filter === value ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setFilter(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {entries.length ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-soft">
          {entries.map((notification) => (
            <button
              key={notification.id}
              type="button"
              className={cn(
                "flex w-full items-start gap-4 border-b border-border p-4 text-left last:border-0 sm:p-5",
                !notification.read && "bg-secondary/35",
              )}
              onClick={() => openNotice(notification.id)}
            >
              <span
                className={cn(
                  "mt-0.5 grid size-10 shrink-0 place-items-center rounded-full",
                  notification.tone === "match"
                    ? "bg-campus-blue/10 text-campus-blue"
                    : notification.tone === "claim"
                      ? "bg-campus-yellow/20 text-foreground"
                      : notification.tone === "return"
                        ? "bg-campus-found-soft text-campus-found"
                        : "bg-secondary text-primary",
                )}
              >
                {notification.tone === "match" ? (
                  <Sparkles size={18} />
                ) : notification.tone === "claim" ? (
                  <ClipboardCheck size={18} />
                ) : notification.tone === "return" ? (
                  <HandHeart size={18} />
                ) : (
                  <Search size={18} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold">
                  {notification.title}
                  {!notification.read && <span className="size-2 rounded-full bg-primary" />}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {notification.detail}
                </span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{notification.time}</span>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          title="You’re all caught up"
          text="New matches and updates will show up here."
          action={
            <Button asChild variant="outline">
              <Link to="/browse">Browse items</Link>
            </Button>
          }
        />
      )}
    </Container>
  );
}

function VerifierDashboard() {
  const { claims, items, reviewClaim } = useCampusFind();
  const [selectedId, setSelectedId] = useState("");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const selected = claims.find((claim) => claim.id === selectedId);
  const selectedItem = selected ? items.find((item) => item.id === selected.itemId) : undefined;

  function completeReview(status: "Approved" | "Rejected") {
    const parsed = z
      .string()
      .trim()
      .min(5, "Add a short review note.")
      .max(300, "Keep the note under 300 characters.")
      .safeParse(note);
    if (!parsed.success) {
      setNoteError(parsed.error.issues[0]?.message ?? "Add a short review note.");
      return;
    }
    if (!selected) return;
    reviewClaim(selected.id, status);
    toast.success(status === "Approved" ? "Claim approved" : "Claim rejected", {
      description: "The review note has been added to the handover record.",
    });
    setSelectedId("");
    setNote("");
    setNoteError("");
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Campus team"
        title={selected ? "Review claim" : "Verifier dashboard"}
        description={
          selected
            ? `Checking a claim for ${selected.itemTitle}.`
            : "Review ownership details and keep handoffs moving safely."
        }
        action={
          selected ? (
            <Button variant="outline" onClick={() => setSelectedId("")}>
              <ArrowLeft size={16} />
              Back to queue
            </Button>
          ) : undefined
        }
      />
      {!selected ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              icon={ClipboardCheck}
              label="Claims to review"
              value={claims.filter((claim) => claim.status === "In review").length}
              note="Proof details are ready to compare"
              tone="coral"
            />
            <StatCard
              icon={BadgeCheck}
              label="Reviewed today"
              value={3}
              note="Keep the queue moving"
              tone="blue"
            />
            <StatCard
              icon={HandHeart}
              label="Handovers complete"
              value={12}
              note="This week across campus"
              tone="green"
            />
          </div>
          <section className="mt-9">
            <SectionTitle
              title="Claims queue"
              description="Open a claim to compare the item and ownership details."
            />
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
                  {claims.map((claim) => (
                    <tr key={claim.id}>
                      <td className="px-4 py-3 font-semibold">{claim.itemTitle}</td>
                      <td className="px-4 py-3 text-muted-foreground">{claim.claimant}</td>
                      <td className="px-4 py-3 text-muted-foreground">{claim.submittedAt}</td>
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
                          }}
                        >
                          {claim.status === "In review" ? "Review" : "View"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="mt-9">
            <SectionTitle
              title="Handover log"
              description="Recent outcomes recorded by the campus team."
            />
            <div className="rounded-lg border border-border bg-card shadow-soft">
              {claims
                .filter((claim) => claim.status !== "In review")
                .map((claim) => (
                  <div
                    key={claim.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 last:border-0"
                  >
                    <div>
                      <p className="font-semibold">{claim.itemTitle}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {claim.claimant} · {claim.submittedAt}
                      </p>
                    </div>
                    <StatusPill status={claim.status} />
                  </div>
                ))}
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-md bg-secondary text-primary">
                  <PackageSearch size={17} />
                </span>
                <h2 className="font-display font-bold">Item on record</h2>
              </div>
              {selectedItem && (
                <>
                  <PhotoPlaceholder category={selectedItem.category} />
                  <div className="mt-4">
                    <div className="flex flex-wrap gap-2">
                      <KindPill kind={selectedItem.kind} />
                      <StatusPill status={selectedItem.status} />
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold">{selectedItem.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {selectedItem.description}
                    </p>
                    <div className="mt-4 flex gap-5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} />
                        {selectedItem.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={14} />
                        {formatDate(selectedItem.date)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="rounded-lg border border-border bg-card p-5 shadow-soft">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-md bg-campus-blue/10 text-campus-blue">
                  <UserRound size={17} />
                </span>
                <h2 className="font-display font-bold">Claimant’s proof</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Submitted by <strong className="text-foreground">{selected.claimant}</strong> ·{" "}
                {selected.submittedAt}
              </p>
              <blockquote className="mt-4 rounded-md bg-muted p-4 text-sm leading-6 text-foreground">
                “{selected.proof}”
              </blockquote>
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
                  placeholder="Record what you checked or what the claimant should do next."
                />
                {noteError && (
                  <p className="text-xs font-medium text-destructive" role="alert">
                    {noteError}
                  </p>
                )}
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button className="flex-1" onClick={() => completeReview("Approved")}>
                  <Check size={16} />
                  Approve claim
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => completeReview("Rejected")}
                >
                  <XCircle size={16} />
                  Reject claim
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </Container>
  );
}

type AdminTab = "Overview" | "Users" | "Catalog" | "Flagged";

function AdminDashboard() {
  const { items } = useCampusFind();
  const [tab, setTab] = useState<AdminTab>("Overview");
  const [categories, setCategories] = useState<string[]>([...itemCategories]);
  const [locations, setLocations] = useState<string[]>([...campusLocations]);
  const [newCategory, setNewCategory] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [flagged, setFlagged] = useState([
    "Duplicate listing: Blue stainless steel bottle",
    "Unclear photo: Student ID card",
  ]);
  const returned = items.filter((item) => item.status === "Returned").length;
  const returnRate = items.length ? Math.round((returned / items.length) * 100) : 0;

  function addCatalogEntry(kind: "category" | "location") {
    const value = kind === "category" ? newCategory.trim() : newLocation.trim();
    const parsed = z
      .string()
      .trim()
      .min(2, "Use at least 2 characters.")
      .max(40, "Keep it under 40 characters.")
      .safeParse(value);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check this entry.");
      return;
    }
    const existing = kind === "category" ? categories : locations;
    if (existing.some((entry) => entry.toLowerCase() === parsed.data.toLowerCase())) {
      toast.error("That entry already exists.");
      return;
    }
    if (kind === "category") {
      setCategories((current) => [...current, parsed.data]);
      setNewCategory("");
    } else {
      setLocations((current) => [...current, parsed.data]);
      setNewLocation("");
    }
    toast.success(`${kind === "category" ? "Category" : "Location"} added`);
  }

  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Campus operations"
        title="Admin dashboard"
        description="A live view of reports, returns, and the campus lost-and-found board."
        action={
          <span className="inline-flex items-center gap-2 rounded-full bg-campus-found-soft px-3 py-1.5 text-xs font-bold text-campus-found">
            <span className="size-2 rounded-full bg-campus-found" />
            Demo data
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
            onClick={() => setTab(value)}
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
              value={items.length - returned}
              note="Open, matched, or claimed"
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
            <ChartPanel title="Items per week" subtitle="Reports added across recent weeks">
              {[
                { label: "Oct 27", value: 38 },
                { label: "Nov 3", value: 62 },
                { label: "Nov 10", value: 46 },
                { label: "Nov 17", value: 78 },
                { label: "Nov 24", value: 59 },
                { label: "Dec 1", value: 91 },
              ].map((row, index) => (
                <div key={row.label} className="flex items-center gap-3 text-xs">
                  <span className="w-12 shrink-0 text-muted-foreground">{row.label}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        index % 2 ? "bg-campus-blue" : "bg-primary",
                      )}
                      style={{ width: `${row.value}%` }}
                    />
                  </div>
                  <span className="w-7 text-right font-semibold">{Math.round(row.value / 9)}</span>
                </div>
              ))}
            </ChartPanel>
            <ChartPanel title="Items by category" subtitle="Current reports by item type">
              {categories.slice(0, 7).map((entry, index) => {
                const count = items.filter((item) => item.category === entry).length;
                const width = Math.max(12, Math.round((count / Math.max(1, items.length)) * 100));
                return (
                  <div key={entry} className="flex items-center gap-3 text-xs">
                    <span className="w-24 shrink-0 truncate text-muted-foreground">{entry}</span>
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
                        style={{ width: `${width}%` }}
                      />
                    </div>
                    <span className="w-7 text-right font-semibold">{count}</span>
                  </div>
                );
              })}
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
                  {items.slice(0, 5).map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-semibold">{item.title}</td>
                      <td className="px-4 py-3">
                        <KindPill kind={item.kind} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.location}</td>
                      <td className="px-4 py-3">
                        <StatusPill status={item.status} />
                      </td>
                    </tr>
                  ))}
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
            items={categories}
            value={newCategory}
            onValue={setNewCategory}
            onAdd={() => addCatalogEntry("category")}
            onRemove={(entry) =>
              setCategories((current) => current.filter((value) => value !== entry))
            }
          />
          <CatalogPanel
            title="Manage locations"
            items={locations}
            value={newLocation}
            onValue={setNewLocation}
            onAdd={() => addCatalogEntry("location")}
            onRemove={(entry) =>
              setLocations((current) => current.filter((value) => value !== entry))
            }
          />
        </div>
      )}
      {tab === "Flagged" && (
        <section>
          <SectionTitle
            title="Flagged content"
            description="Review reports that may need a second look."
          />
          {flagged.length ? (
            <div className="space-y-3">
              {flagged.map((entry) => (
                <div
                  key={entry}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-campus-lost-soft text-campus-lost">
                      <Flag size={17} />
                    </span>
                    <div>
                      <p className="font-semibold">{entry}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Flagged for review · Today
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFlagged((current) => current.filter((value) => value !== entry));
                        toast("Flag dismissed");
                      }}
                    >
                      Dismiss
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setFlagged((current) => current.filter((value) => value !== entry));
                        toast.success("Report removed from the queue");
                      }}
                    >
                      Remove report
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No flagged reports" text="There are no items waiting for review." />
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

function UsersPanel() {
  const [filter, setFilter] = useState("");
  const [users, setUsers] = useState([
    {
      name: "Alex Morgan",
      email: "alex.morgan@campus.edu",
      role: "Student",
      joined: "Nov 8",
      active: true,
    },
    {
      name: "Amara Khan",
      email: "amara.khan@campus.edu",
      role: "Student",
      joined: "Nov 11",
      active: true,
    },
    {
      name: "Jordan Lee",
      email: "jordan.lee@campus.edu",
      role: "Verifier",
      joined: "Oct 26",
      active: true,
    },
    {
      name: "Sam Rivera",
      email: "sam.rivera@campus.edu",
      role: "Student",
      joined: "Oct 14",
      active: false,
    },
    {
      name: "Taylor Brooks",
      email: "taylor.brooks@campus.edu",
      role: "Admin",
      joined: "Sep 2",
      active: true,
    },
  ]);
  const visible = users.filter((user) =>
    `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(filter.toLowerCase()),
  );
  return (
    <section>
      <SectionTitle
        title="Manage users"
        description="Review demo accounts and campus access roles."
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
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((user) => (
              <tr key={user.email}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{user.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
                </td>
                <td className="px-4 py-3">{user.role}</td>
                <td className="px-4 py-3 text-muted-foreground">{user.joined}</td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold",
                      user.active
                        ? "bg-campus-found-soft text-campus-found"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {user.active ? "Active" : "Paused"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setUsers((current) =>
                        current.map((entry) =>
                          entry.email === user.email ? { ...entry, active: !entry.active } : entry,
                        ),
                      );
                      toast.success(user.active ? "Access paused" : "Access restored");
                    }}
                  >
                    {user.active ? "Pause" : "Restore"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No users match that search.
          </p>
        )}
      </div>
    </section>
  );
}

function CatalogPanel({
  title,
  items,
  value,
  onValue,
  onAdd,
  onRemove,
}: {
  title: string;
  items: string[];
  value: string;
  onValue: (value: string) => void;
  onAdd: () => void;
  onRemove: (value: string) => void;
}) {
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
        />
        <Button type="submit" size="icon" aria-label="Add entry">
          <Plus size={17} />
        </Button>
      </form>
      <div className="mt-4 divide-y divide-border">
        {items.map((entry) => (
          <div key={entry} className="flex items-center justify-between gap-3 py-2.5">
            <span className="text-sm font-medium">{entry}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${entry}`}
              onClick={() => {
                onRemove(entry);
                toast("Entry removed");
              }}
            >
              <X size={15} />
            </Button>
          </div>
        ))}
      </div>
    </div>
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
            body: "Choose lost or found, add a clear description, date, and nearby campus location. A photo can help, too.",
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
            body: "Claimants answer proof questions. A campus verifier checks the details before arranging a pickup.",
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
        "Open the item report and answer the proof questions with details only the owner would know. A campus verifier will review your response.",
    },
    {
      id: "pickup",
      question: "Where are found items kept?",
      answer:
        "The report shows the current handoff point, such as a staffed library or student services desk. Check the listing before heading over.",
    },
    {
      id: "photo",
      question: "Do I need to add a photo?",
      answer:
        "A photo is helpful but not required. A clear description of color, marks, or other identifying details works too.",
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
            <FormField label="Campus email" error={errors["email"]}>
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
  const { role, setRole } = useCampusFind();
  const [values, setValues] = useState({
    name: "Alex Morgan",
    email: "alex.morgan@campus.edu",
    department: "Computer Science",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    toast.success("Profile saved");
    setErrors({});
  }
  return (
    <Container className="py-8 sm:py-11">
      <SectionTitle
        eyebrow="Your account"
        title="Profile"
        description="Keep your contact details and campus role up to date."
      />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="rounded-lg border border-border bg-card p-6 text-center shadow-soft">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary text-primary">
            <UserRound size={34} />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold">{values.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{values.department}</p>
          <span className="mt-4 inline-flex rounded-full bg-campus-blue/10 px-3 py-1 text-xs font-bold text-campus-blue">
            {role}
          </span>
          <div className="mt-6 border-t border-border pt-5 text-left">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Demo role
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {(["Student", "Verifier", "Admin"] as const).map((entry) => (
                <Button
                  key={entry}
                  variant={role === entry ? "secondary" : "ghost"}
                  size="sm"
                  className="px-2"
                  aria-pressed={role === entry}
                  onClick={() => setRole(entry)}
                >
                  {entry}
                </Button>
              ))}
            </div>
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
            />
          </FormField>
          <FormField label="Campus email" error={errors["email"]}>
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
              maxLength={80}
            />
          </FormField>
          <div className="border-t border-border pt-5">
            <Button type="submit">
              Save changes <Check size={16} />
            </Button>
          </div>
        </form>
      </div>
    </Container>
  );
}

export function CampusFindPage({ page, itemId }: { page: Screen; itemId?: string | undefined }) {
  let content: ReactNode;
  switch (page) {
    case "home":
      content = <HomePage />;
      break;
    case "browse":
      content = <BrowsePage />;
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
    case "notifications":
      content = <NotificationsPage />;
      break;
    case "verifier":
      content = <VerifierDashboard />;
      break;
    case "admin":
      content = <AdminDashboard />;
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
                <Link to="/">Go home</Link>
              </Button>
            }
          />
        </Container>
      );
  }
  return <AppFrame>{content}</AppFrame>;
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}
