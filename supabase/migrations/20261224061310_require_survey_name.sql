alter table public.gaming_survey
  alter column full_name set not null,
  add constraint gaming_survey_full_name_valid
    check (char_length(full_name) <= 120 and full_name ~ '[^[:space:]]');
