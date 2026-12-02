import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/profile")({
  head: () =>
    campusFindHead("Profile | CampusFind", "Manage your campus contact details and demo role."),
  component: () => <CampusFindPage page="profile" />,
});
