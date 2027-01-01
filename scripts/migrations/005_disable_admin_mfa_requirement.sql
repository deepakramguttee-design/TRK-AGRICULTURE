-- Retire l'exigence 2FA (aal2) pour les admins, a la demande du proprietaire.
-- Le role admin/operator reste verifie. Applique en production le 2027-01-01.
create or replace function public.is_admin()
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$function$;

create or replace function public.is_staff()
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'operator')
  );
$function$;

drop policy if exists admin_writes_need_aal2 on public.orders;

-- RETOUR EN ARRIERE (reactiver la 2FA) : executer le bloc ci-dessous, puis
-- annuler le commit du site et redeployer create-team-member et delete-user.
/*
create or replace function public.is_admin()
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select (auth.jwt() ->> 'aal') = 'aal2'
     and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$function$;

create or replace function public.is_staff()
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (p.role = 'operator' or (p.role = 'admin' and (auth.jwt() ->> 'aal') = 'aal2'))
  );
$function$;

create policy admin_writes_need_aal2 on public.orders
  as restrictive for update to authenticated
  using (
    ((select profiles.role from public.profiles where profiles.id = auth.uid()) <> 'admin')
    or ((select auth.jwt() ->> 'aal') = 'aal2')
  );
*/
