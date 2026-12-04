CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT coalesce(_user_id = auth.uid(), false)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = auth.uid()
        AND role = _role
    );
$function$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT coalesce(_user_id = auth.uid(), false)
    AND (
      public.has_role(auth.uid(), 'verifier'::public.app_role)
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );
$function$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "insert own items" ON public.items;
CREATE POLICY "insert own items"
ON public.items
FOR INSERT
TO authenticated
WITH CHECK (reported_by = auth.uid() AND public.has_role(auth.uid(), 'student'::public.app_role));

DROP POLICY IF EXISTS "update own open items" ON public.items;
CREATE POLICY "update own open items"
ON public.items
FOR UPDATE
TO authenticated
USING (reported_by = auth.uid() AND status = 'open'::public.item_status)
WITH CHECK (reported_by = auth.uid() AND status = 'open'::public.item_status);

DROP POLICY IF EXISTS "create own claim on others items" ON public.claims;
CREATE POLICY "create own claim on others items"
ON public.claims
FOR INSERT
TO authenticated
WITH CHECK (
  claimant_id = auth.uid()
  AND status = 'pending'::public.claim_status
  AND EXISTS (
    SELECT 1
    FROM public.items
    WHERE items.id = claims.item_id
      AND items.reported_by <> auth.uid()
  )
);