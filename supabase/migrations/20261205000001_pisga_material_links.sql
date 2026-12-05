-- Pisga companion app · learning materials: links and publishing
--
-- What this script changes
--   1. A material is either an uploaded file or a link (for example a video on YouTube or
--      Vimeo). A link must be a full https:// address.
--   2. Every material is published or a draft. Participants and mentors see only published
--      materials; staff see everything.
--   3. The same rule applies to the stored files: a participant can download a file only
--      while its material is published. Until now any member could read every stored file.
--
-- Materials that already exist stay published, so nothing disappears for participants.
-- New materials are drafts unless the staff member publishes them when adding them.

-- ---------------------------------------------------------------------------
-- 1. Files and links
-- ---------------------------------------------------------------------------

alter table pisga.session_materials
  add column kind text not null default 'file'
    constraint session_materials_kind_check check (kind in ('file', 'link')),
  add column url text;

alter table pisga.session_materials alter column storage_path drop not null;

alter table pisga.session_materials add constraint session_materials_source_check check (
  (kind = 'file' and storage_path is not null and url is null)
  or (kind = 'link' and storage_path is null and url ~ '^https://[^[:space:]]+$' and length(url) <= 2000)
);

comment on column pisga.session_materials.kind is 'file: stored in the pisga-materials bucket. link: an external https address.';
comment on column pisga.session_materials.url is 'Address of a link. Opened in a new tab; never embedded in the site.';

-- ---------------------------------------------------------------------------
-- 2. Publishing
-- ---------------------------------------------------------------------------

-- Added with "true" so that the materials already uploaded stay visible, then switched to
-- "false" so that a new row is a draft unless it is published explicitly.
alter table pisga.session_materials add column published boolean not null default true;
alter table pisga.session_materials alter column published set default false;
comment on column pisga.session_materials.published is 'Participants and mentors see the material only when true.';

drop policy session_materials_member_read on pisga.session_materials;
create policy session_materials_member_read on pisga.session_materials
  for select to authenticated
  using (
    (select pisga_private.is_staff())
    or ((select pisga_private.is_member()) and published)
  );

-- ---------------------------------------------------------------------------
-- 3. Stored files follow the publishing state of their material
-- ---------------------------------------------------------------------------

create function pisga_private.material_file_published(p_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from pisga.session_materials m
    where m.storage_path = p_name and m.kind = 'file' and m.published
  )
$$;
revoke all on function pisga_private.material_file_published(text) from public;
grant execute on function pisga_private.material_file_published(text) to authenticated, service_role;

drop policy "pisga materials: members read" on storage.objects;
create policy "pisga materials: members read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'pisga-materials'
    and (
      (select pisga_private.is_staff())
      or ((select pisga_private.is_member()) and pisga_private.material_file_published(name))
    )
  );
