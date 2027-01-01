-- 006 : durcissement de l'inscription et des photos produits.
-- APPLIQUEE en production le 2027-01-01 (migration signup_hardening).
-- Aucune ligne existante n'est modifiee ni supprimee.
BEGIN;

-- 1. Le role vient toujours du serveur, jamais des metadonnees du navigateur.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.profiles (id, role, email, phone)
  VALUES (NEW.id, 'customer', NEW.email, NEW.phone)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 2. Plus de rattachement automatique a une fiche existante : ni le telephone
--    ni l'e-mail ne sont verifies a l'inscription. L'equipe rattache a la main.
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_meta  jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_first text := nullif(trim(coalesce(v_meta->>'first_name', v_meta->>'firstName', '')), '');
  v_last  text := nullif(trim(coalesce(v_meta->>'last_name',  v_meta->>'lastName',  '')), '');
  v_full  text := nullif(trim(coalesce(v_meta->>'full_name',  v_meta->>'name',      '')), '');
  v_phone text := nullif(trim(coalesce(new.phone, v_meta->>'phone', '')), '');
  v_email text := lower(nullif(trim(coalesce(new.email, '')), ''));
BEGIN
  -- Numero deja pris par une autre fiche : on cree le compte sans numero
  -- (phone_norm est unique), sans rien reveler de la fiche existante.
  IF EXISTS (SELECT 1 FROM public.customers c
              WHERE c.phone_norm = public.normalize_phone(v_phone)) THEN
    v_phone := NULL;
  END IF;
  INSERT INTO public.customers (user_id, email, phone, first_name, last_name, full_name,
                                account_type, preferred_lang, source)
  VALUES (new.id, v_email, v_phone, v_first, v_last, v_full, 'b2c', 'en', 'app')
  ON CONFLICT DO NOTHING;
  RETURN new;
END;
$$;

-- 3. Le serveur (create-team-member, apres controle admin) peut fixer un role.
CREATE OR REPLACE FUNCTION public.prevent_self_role_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.role IS NOT DISTINCT FROM OLD.role THEN RETURN NEW; END IF;
  IF auth.role() = 'service_role' OR public.is_admin() THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Modification du rôle non autorisée';
END;
$$;

-- 4. Photos produits : ajout et suppression reserves aux admins.
ALTER POLICY admin_upload_images ON storage.objects
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
ALTER POLICY admin_delete_images ON storage.objects
  USING (bucket_id = 'product-images' AND public.is_admin());

COMMIT;
