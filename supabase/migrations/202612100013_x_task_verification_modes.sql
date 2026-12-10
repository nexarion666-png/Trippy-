-- Phase 9: allow quests to use X API verification for likes and follows.
alter table public.trippy_quests
  drop constraint if exists trippy_quests_verification_type_check;

alter table public.trippy_quests
  add constraint trippy_quests_verification_type_check
  check (verification_type in ('manual', 'admin', 'system', 'x_like', 'x_follow'));

comment on column public.trippy_quests.verification_type is
  'Verification mode: x_like checks the authenticated user liked the linked X post; x_follow checks they follow the linked X account; system uses explicit self-confirmation.';
