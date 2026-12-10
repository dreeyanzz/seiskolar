-- Allow DOST Central Office (in addition to System Administrator) to add and
-- update regional office reference rows in public.regions.
drop policy if exists "regions_write_admin" on public.regions;
drop policy if exists "regions_write_admin_or_central" on public.regions;

create policy "regions_write_admin_or_central" on public.regions
  for all to authenticated
  using (public.my_role() in ('admin', 'central'))
  with check (public.my_role() in ('admin', 'central'));
