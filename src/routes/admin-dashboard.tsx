import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage, type AdminTab } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

const validTabs = new Set<AdminTab>(["Overview", "Users", "Catalog", "Flagged"]);

export const Route = createFileRoute("/admin-dashboard")({
  validateSearch: (search: Record<string, unknown>): { tab?: AdminTab } => {
    const raw = search["tab"];
    if (typeof raw === "string" && validTabs.has(raw as AdminTab)) {
      return { tab: raw as AdminTab };
    }
    return {};
  },
  head: () =>
    campusFindHead(
      "Admin Dashboard | CampusFind",
      "Monitor campus lost-and-found reports, users, categories, and flagged items.",
    ),
  component: AdminDashboardRoute,
});

function AdminDashboardRoute() {
  const { tab } = Route.useSearch();
  return <CampusFindPage page="admin" adminTab={tab} />;
}
