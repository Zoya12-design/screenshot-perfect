import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { validateBrowseSearch } from "@/lib/campusfind-data";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/browse")({
  validateSearch: validateBrowseSearch,
  head: () =>
    campusFindHead(
      "Browse items | CampusFind",
      "Search recent lost and found reports across campus.",
    ),
  component: BrowseRoute,
});

function BrowseRoute() {
  const search = Route.useSearch();
  return <CampusFindPage page="browse" browseSearch={search} />;
}
