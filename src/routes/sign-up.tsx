import { createFileRoute } from "@tanstack/react-router";

import { SignUpPage } from "@/components/auth-pages";
import { validateAuthRedirectSearch } from "@/lib/auth-helpers";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/sign-up")({
  validateSearch: validateAuthRedirectSearch,
  head: () =>
    campusFindHead("Create Account | CampusFind", "Create a CampusFind account with your email."),
  component: SignUpRoute,
});

function SignUpRoute() {
  const { redirect } = Route.useSearch();
  return <SignUpPage redirectTo={redirect} />;
}
