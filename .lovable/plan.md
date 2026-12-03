# Supabase authentication for CampusFind

## Build
- Add public sign-in and sign-up pages with full name, university email, password confirmation, field validation, and readable Supabase auth errors.
- Load the signed-in session, profile, and roles into shared auth state; fetch roles only from `user_roles`, show the real profile name, and provide logout.
- Protect the existing app pages, redirect signed-out visitors to sign-in, restrict student/verifier/admin pages by database roles, and show Access Denied for mismatched roles.
- Replace all demo role controls and fake user-role rows; keep CampusFind’s existing visual design and sample item workflows.

## Technical approach
- Use a TanStack pathless authenticated layout with client-side Supabase Auth checks and route-level role guards.
- Read profile and role rows with the existing browser Supabase client so the current RLS policies apply. Use the existing auth trigger for profile creation and the default student role; make no database changes and add no API keys.
- Test role access decisions and verify sign-up/sign-in routing and responsive page behavior. Enforce an email-domain restriction only after the university domain is provided.

## Not included
- Database migrations, role administration, or replacing the existing sample item/claim/notification data with live database records.
