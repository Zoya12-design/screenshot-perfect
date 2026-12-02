import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/admin-dashboard")({
  head: () =>
    campusFindHead(
      "Admin dashboard | CampusFind",
      "Monitor campus lost-and-found reports, users, categories, and flagged items.",
    ),
  component: () => <CampusFindPage page="admin" />,
});
