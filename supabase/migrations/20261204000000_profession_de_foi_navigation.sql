-- Ajoute la page institutionnelle « Ma profession de foi » dans le menu
-- administrable « À propos », immédiatement après « La mission ».
-- Additif et idempotent : aucune entrée existante n'est supprimée ou renommée.

do $$
declare
  a_propos_id nav_items.id%type;
  mission_position nav_items.position%type;
begin
  select id
  into a_propos_id
  from public.nav_items
  where label = 'À propos' and parent_id is null
  limit 1;

  if a_propos_id is not null
     and not exists (
       select 1
       from public.nav_items
       where parent_id = a_propos_id
         and href = '/profession-de-foi'
     ) then
    select position
    into mission_position
    from public.nav_items
    where parent_id = a_propos_id
      and label = 'La mission'
    limit 1;

    mission_position := coalesce(mission_position, 0);

    update public.nav_items
    set position = position + 1
    where parent_id = a_propos_id
      and position > mission_position;

    insert into public.nav_items (parent_id, label, href, position)
    values (a_propos_id, 'Ma profession de foi', '/profession-de-foi', mission_position + 1);
  end if;
end $$;

