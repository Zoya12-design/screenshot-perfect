import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { validateMyClaimsSearch } from "@/lib/campusfind-data";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/my-claims")({
  validateSearch: validateMyClaimsSearch,
  head: () =>
    campusFindHead(
      "My Claims | CampusFind",
      "Track the status of your submitted ownership claims.",
    ),
  component: MyClaimsRoute,
});

function MyClaimsRoute() {
  const search = Route.useSearch();
  return <CampusFindPage page="my-claims" myClaimsSearch={search} />;
}
