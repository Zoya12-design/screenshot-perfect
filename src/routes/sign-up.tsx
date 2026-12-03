import { createFileRoute } from "@tanstack/react-router";

import { SignUpPage } from "@/components/auth-pages";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/sign-up")({
  head: () =>
    campusFindHead("Create account | CampusFind", "Create a CampusFind account with your email."),
  component: SignUpPage,
});
