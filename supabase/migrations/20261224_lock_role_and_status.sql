-- A person may edit their own profile, but not what they are allowed to do.
--
-- Before this file:
--   * handle_new_user() took the role from the sign up form's metadata, so
--     whoever called the sign up address directly could ask to be an admin.
--   * the update policy on profiles let people change every column of their own
--     row, and "role" and "status" are columns of that row.

-- 1. New accounts are students. Only the server can write raw_app_meta_data, so
--    a role found there was put there by an admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE((NEW.raw_app_meta_data->>'role')::public.app_role, 'student'::public.app_role),
    'active'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2. Requests that come from a browser cannot set role or status unless an
--    admin sent them. The server's own key is not affected.
CREATE OR REPLACE FUNCTION public.lock_role_and_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(auth.role(), '') NOT IN ('anon', 'authenticated') OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'student';
    NEW.status := 'active';
  ELSIF NEW.role IS DISTINCT FROM OLD.role OR NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Only an admin can change a role or a status' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lock_role_and_status ON public.profiles;
CREATE TRIGGER lock_role_and_status
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.lock_role_and_status();

-- To look at the accounts that hold extra rights today, run this and check
-- that you know every one of them:
--   SELECT email, role, status, created_at FROM public.profiles WHERE role <> 'student' ORDER BY created_at DESC;
