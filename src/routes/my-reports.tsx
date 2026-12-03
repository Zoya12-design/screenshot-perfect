import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { validateMyReportsSearch } from "@/lib/campusfind-data";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/my-reports")({
  validateSearch: validateMyReportsSearch,
  head: () =>
    campusFindHead(
      "My reports | CampusFind",
      "View, edit, or delete your open lost and found reports.",
    ),
  component: MyReportsRoute,
});

function MyReportsRoute() {
  const search = Route.useSearch();
  return <CampusFindPage page="my-reports" myReportsSearch={search} />;
}
