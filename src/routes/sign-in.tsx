import { createFileRoute } from "@tanstack/react-router";

import { SignInPage } from "@/components/auth-pages";
import { validateAuthRedirectSearch } from "@/lib/auth-helpers";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/sign-in")({
  validateSearch: validateAuthRedirectSearch,
  head: () =>
    campusFindHead("Sign In | CampusFind", "Sign in with your email to access CampusFind."),
  component: SignInRoute,
});

function SignInRoute() {
  const { redirect } = Route.useSearch();
  return <SignInPage redirectTo={redirect} />;
}
