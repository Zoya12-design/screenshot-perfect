import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/help")({
  head: () =>
    campusFindHead(
      "Contact & Help | CampusFind",
      "Answers to common questions and a contact form for the campus team.",
    ),
  component: () => <CampusFindPage page="help" />,
});
