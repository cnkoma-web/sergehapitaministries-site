-- La Vie Supérieure rejoint le même lot d'autorisation que les trois rubriques
-- quotidiennes. Le cron et le lecteur quotidien restent inchangés hors présence
-- explicite d'un document final Publication-lvs-AAAA-MM-JJ dans « À publier ».
alter table public.editorial_jobs
  drop constraint if exists editorial_jobs_type_check;

alter table public.editorial_jobs
  add constraint editorial_jobs_type_check
  check (type in ('rm', 'jc', 'qdlb', 'vs'));
