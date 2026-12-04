import { Link } from "@tanstack/react-router";
import {
  Archive,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock3,
  CreditCard,
  HandHeart,
  KeyRound,
  Laptop,
  Loader2,
  MapPin,
  PackageSearch,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  formatClaimStatus,
  formatItemStatus,
  formatItemType,
  getPaginationRange,
  type CampusItemRecord,
  type ClaimStatusDb,
  type ItemStatusDb,
  type ItemTypeDb,
} from "@/lib/campusfind-data";
import { cn } from "@/lib/utils";

export const cardSurfaceClass = "rounded-lg border border-border bg-card shadow-soft";

export const tableWrapperClass =
  "overflow-x-auto rounded-lg border border-border bg-card shadow-soft";

export const tableHeadClass =
  "border-b border-border bg-muted/70 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground";

export const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 outline-none transition focus:ring-2 focus:ring-ring";

export function getInputClass(hasError?: boolean) {
  return cn(inputClass, hasError && "border-destructive focus:ring-destructive/40");
}

export function ControlTooltip({ content, children }: { content: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs font-medium">
        {content}
      </TooltipContent>
    </Tooltip>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
  as = "h1",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  as?: "h1" | "h2";
}) {
  const Heading = as;
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            {eyebrow}
          </p>
        )}
        <Heading
          className={cn(
            "font-display font-extrabold tracking-tight text-foreground",
            as === "h1" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-[1.65rem]",
          )}
        >
          {title}
        </Heading>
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

export interface BreadcrumbEntry {
  label: string;
  to?: string | undefined;
  search?: Record<string, unknown> | undefined;
  onClick?: (() => void) | undefined;
}

export function Breadcrumbs({
  items,
  className,
}: {
  items: readonly BreadcrumbEntry[];
  className?: string | undefined;
}) {
  if (items.length === 0) return null;
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex flex-wrap items-center gap-1.5 text-xs", className)}
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  size={13}
                  className="shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              {isLast ? (
                <span
                  aria-current="page"
                  className="max-w-[260px] truncate font-semibold text-foreground"
                >
                  {item.label}
                </span>
              ) : item.to ? (
                <Link
                  to={item.to as "/"}
                  search={item.search as never}
                  onClick={item.onClick}
                  className="font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.label}
                </Link>
              ) : item.onClick ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.label}
                </button>
              ) : (
                <span className="font-medium text-muted-foreground">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function StatusPill({ status }: { status: ItemStatusDb | ClaimStatusDb | "handed_over" }) {
  const styles: Record<string, string> = {
    open: "border-campus-blue/25 bg-campus-blue/10 text-campus-blue",
    claimed: "border-campus-yellow/50 bg-campus-yellow/20 text-foreground",
    returned: "border-campus-found/25 bg-campus-found-soft text-campus-found",
    archived: "border-border bg-muted text-muted-foreground",
    pending: "border-campus-yellow/50 bg-campus-yellow/20 text-foreground",
    approved: "border-campus-found/25 bg-campus-found-soft text-campus-found",
    rejected: "border-campus-lost/25 bg-campus-lost-soft text-campus-lost",
    handed_over: "border-campus-found/25 bg-campus-found-soft text-campus-found",
  };
  const icons: Record<string, LucideIcon> = {
    open: CircleDot,
    claimed: Clock3,
    returned: CheckCircle2,
    archived: Archive,
    pending: Clock3,
    approved: BadgeCheck,
    rejected: XCircle,
    handed_over: HandHeart,
  };
  const Icon = icons[status] ?? CircleDot;
  const label =
    status === "handed_over"
      ? "Handed over"
      : status === "pending" || status === "approved" || status === "rejected"
        ? formatClaimStatus(status)
        : formatItemStatus(status);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap",
        styles[status] ?? "border-border bg-muted text-muted-foreground",
      )}
    >
      <Icon size={12} aria-hidden="true" className="shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function KindPill({ kind }: { kind: ItemTypeDb }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap",
        kind === "lost"
          ? "border-campus-lost/25 bg-campus-lost-soft text-campus-lost"
          : "border-campus-found/25 bg-campus-found-soft text-campus-found",
      )}
    >
      {formatItemType(kind)}
    </span>
  );
}

function getCategoryVisual(categoryName: string): { icon: LucideIcon; tone: string } {
  const key = categoryName.toLowerCase();
  if (key.includes("id") || key.includes("card")) {
    return { icon: CreditCard, tone: "bg-campus-blue/10 text-campus-blue" };
  }
  if (key.includes("electron") || key.includes("phone") || key.includes("laptop")) {
    return { icon: Laptop, tone: "bg-campus-teal/10 text-campus-teal" };
  }
  if (key.includes("book") || key.includes("note")) {
    return { icon: BookOpen, tone: "bg-campus-yellow/15 text-foreground" };
  }
  if (key.includes("key")) {
    return { icon: KeyRound, tone: "bg-campus-coral/10 text-campus-coral" };
  }
  if (key.includes("bag") || key.includes("pack")) {
    return { icon: ShoppingBag, tone: "bg-campus-found-soft text-campus-found" };
  }
  if (key.includes("cloth") || key.includes("apparel")) {
    return { icon: Shirt, tone: "bg-campus-lost-soft text-campus-lost" };
  }
  if (key.includes("accessor") || key.includes("wallet") || key.includes("bottle")) {
    return { icon: Sparkles, tone: "bg-secondary text-secondary-foreground" };
  }
  return { icon: PackageSearch, tone: "bg-secondary text-primary" };
}

export function PhotoPlaceholder({
  categoryName,
  large = false,
}: {
  categoryName: string;
  large?: boolean;
}) {
  const { icon: Icon, tone } = getCategoryVisual(categoryName);
  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden bg-secondary",
        large ? "aspect-[1.25/1] rounded-lg sm:aspect-[1.45/1]" : "aspect-[1.45/1] rounded-t-lg",
      )}
      role="img"
      aria-label={`${categoryName} item preview`}
    >
      <div
        className={cn(
          "absolute -right-7 -top-8 size-32 rounded-full opacity-50",
          tone.split(" ")[0],
        )}
      />
      <div
        className={cn(
          "relative grid place-items-center rounded-xl",
          large ? "size-24" : "size-16",
          tone,
        )}
      >
        <Icon size={large ? 42 : 29} strokeWidth={1.6} aria-hidden="true" />
      </div>
      {large && (
        <span className="absolute bottom-3 left-3 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          {categoryName}
        </span>
      )}
    </div>
  );
}

export function ItemCard({
  item,
  layout = "grid",
}: {
  item: CampusItemRecord;
  layout?: "grid" | "list";
}) {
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
        <PhotoPlaceholder categoryName={item.categoryName} />
      </div>
      <div className="min-w-0 flex-1 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <KindPill kind={item.type} />
          <StatusPill status={item.status} />
        </div>
        <h3 className="font-display text-base font-bold text-foreground group-hover:text-primary">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
          {item.description || "No additional description provided."}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin size={14} aria-hidden="true" />
            {item.locationName}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={14} aria-hidden="true" />
            {formatDate(item.date_occurred)}
          </span>
        </div>
      </div>
      <div className="hidden items-center pr-5 text-muted-foreground sm:flex">
        <ChevronRight size={18} aria-hidden="true" />
      </div>
    </Link>
  );
}

export function StatCard({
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
        <span
          className={cn("grid size-10 place-items-center rounded-md", toneClass)}
          aria-hidden="true"
        >
          <Icon size={20} />
        </span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/70 px-6 py-10 text-center">
      <span
        className="mb-4 grid size-12 place-items-center rounded-full bg-secondary text-primary"
        aria-hidden="true"
      >
        <PackageSearch size={23} />
      </span>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PaginationBar({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "results",
}: {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  if (totalItems === 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  const pages = getPaginationRange(safePage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-soft sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs font-medium text-muted-foreground">
        Showing <strong className="text-foreground">{start}</strong>–
        <strong className="text-foreground">{end}</strong> of{" "}
        <strong className="text-foreground">{totalItems}</strong> {itemLabel}
      </p>
      <div className="flex flex-wrap items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
          Previous
        </Button>
        {pages.map((entry, idx) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-xs font-semibold text-muted-foreground"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <Button
              key={entry}
              type="button"
              variant={entry === safePage ? "default" : "outline"}
              size="sm"
              className="min-w-8 px-2.5"
              aria-label={`Page ${entry}`}
              aria-current={entry === safePage ? "page" : undefined}
              onClick={() => onPageChange(entry)}
            >
              {entry}
            </Button>
          ),
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight size={15} />
        </Button>
      </div>
    </nav>
  );
}

export function ItemGridSkeleton({
  count = 6,
  layout = "grid",
}: {
  count?: number;
  layout?: "grid" | "list";
}) {
  return (
    <div
      className={cn(
        "grid gap-4",
        layout === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1",
      )}
      aria-busy="true"
      aria-label="Loading items"
    >
      {Array.from({ length: count }, (_, key) => (
        <div
          key={key}
          className={cn(
            "overflow-hidden rounded-lg border border-border bg-card shadow-soft",
            layout === "list" && "sm:flex sm:items-stretch",
          )}
        >
          <div
            className={cn(
              "animate-pulse bg-muted",
              layout === "list" ? "aspect-[1.45/1] sm:w-52 sm:shrink-0" : "aspect-[1.45/1]",
            )}
          />
          <div className="flex-1 space-y-3 p-4">
            <div className="flex gap-2">
              <div className="h-5 w-14 animate-pulse rounded-full bg-muted" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-border bg-card shadow-soft"
      aria-busy="true"
      aria-label="Loading table"
    >
      <div className="border-b border-border bg-muted px-4 py-3">
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }, (_, c) => (
            <div key={c} className="h-3.5 w-20 animate-pulse rounded bg-background/70" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, r) => (
          <div
            key={r}
            className="grid items-center gap-4 px-4 py-4"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }, (_, c) => (
              <div
                key={c}
                className={cn("h-4 animate-pulse rounded bg-muted", c === 0 ? "w-4/5" : "w-2/3")}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading list">
      {Array.from({ length: count }, (_, key) => (
        <div key={key} className="rounded-lg border border-border bg-card p-5 shadow-soft">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="h-5 w-48 animate-pulse rounded bg-muted" />
              <div className="h-3.5 w-64 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="mt-4 h-12 w-full animate-pulse rounded-md bg-muted/70" />
        </div>
      ))}
    </div>
  );
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  counter,
  error,
  children,
}: {
  label: string;
  htmlFor?: string | undefined;
  required?: boolean | undefined;
  hint?: string | undefined;
  counter?: ReactNode | undefined;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="block text-sm font-semibold text-foreground">
          {label}
          {required && (
            <span className="ml-1 text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {!required && (
          <span className="text-[11px] font-medium text-muted-foreground">Optional</span>
        )}
      </div>
      {children}
      {(error || hint || counter) && (
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div className="min-w-0 flex-1">
            {error ? (
              <p className="text-xs font-medium text-destructive" role="alert">
                {error}
              </p>
            ) : hint ? (
              <p className="text-xs text-muted-foreground">{hint}</p>
            ) : null}
          </div>
          {counter && <div className="shrink-0 text-xs">{counter}</div>}
        </div>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  details,
  confirmLabel,
  cancelLabel = "Cancel",
  variant = "default",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  details?: ReactNode | undefined;
  confirmLabel: string;
  cancelLabel?: string | undefined;
  variant?: "default" | "destructive" | undefined;
  busy?: boolean | undefined;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-xl font-bold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-6 text-muted-foreground">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {details && (
          <div className="rounded-md border border-border bg-secondary/40 p-3 text-sm text-foreground">
            {details}
          </div>
        )}
        <AlertDialogFooter className="mt-2 gap-2">
          <AlertDialogCancel disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </AlertDialogCancel>
          <Button type="button" variant={variant} disabled={busy} onClick={onConfirm}>
            {busy && <Loader2 size={15} className="animate-spin" />}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function Modal({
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

export function formatDate(value: string) {
  const datePart = value.length >= 10 ? value.slice(0, 10) : value;
  const date = new Date(`${datePart}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}

export function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}
