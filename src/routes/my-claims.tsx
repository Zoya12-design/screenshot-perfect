import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/my-claims")({
  head: () =>
    campusFindHead(
      "My claims | CampusFind",
      "Track the status of your submitted ownership claims.",
    ),
  component: () => <CampusFindPage page="my-claims" />,
});
