-- Migration 002: Seed baseline SEIskolar reference data, real Supabase Auth accounts,
-- initial filings (current + historical term), batches, remittances, and audit entries.
-- All personas use invented names and @example.test addresses per AGENTS.md.
-- Default prototype password for seeded accounts: Seiskolar2026!

-- 1. Regions
insert into public.regions (code, name, office, address, run_by, in_use_from, until, in_use) values
  ('VII', 'Central Visayas', 'DOST-VII Regional Office', 'Sudlon, Lahug, Cebu City', 'A DOST Regional Office', '2024-01-01', '', true),
  ('VI', 'Western Visayas', 'DOST-VI Regional Office', 'Magsaysay Village, La Paz, Iloilo City', 'A DOST Regional Office', '2024-01-01', '', true),
  ('X', 'Northern Mindanao', 'DOST-X Regional Office', 'Carmen, Cagayan de Oro City', 'A DOST Regional Office', '2024-01-01', '', true),
  ('NCR', 'National Capital Region', 'DOST-NCR Regional Office', 'DOST Compound, Bicutan, Taguig City', 'A DOST Regional Office', '2024-01-01', '', true)
on conflict (code) do nothing;

-- 2. Schools
insert into public.schools (id, name, short, code, region, portal_address, coordinator, scholars_count, cleared_count, not_yet_verified_count, oldest_not_filed_days, primary_color, accent_color, grading_lowest, grading_highest, higher_is_better, passing_grade, threshold) values
  ('citu', 'Cebu Institute of Technology – University', 'CIT-U', 'CITU', 'DOST-VII', 'citu.seiskolar.example.test', 'Ruel Mendoza', 184, 121, 78, 34, '#800000', '#F2C200', '1.00', '5.00', true, '3.00', '3.50'),
  ('lsc', 'Lapu Science College', 'Lapu Science College', 'LSC', 'DOST-VII', 'lsc.seiskolar.example.test', 'Dina Flores', 96, 70, 31, 30, '#1B4965', '#F2B705', '1.00', '5.00', false, '3.00', '2.50'),
  ('siit', 'San Isidro Institute of Technology', 'San Isidro Institute of Technology', 'SIIT', 'DOST-VII', 'siit.seiskolar.example.test', 'Ramil Ortega', 52, 47, 6, 41, '#1E5631', '#F2B705', '0', '100', true, '75', '85'),
  ('msc', 'Mabini State College', 'Mabini State College', 'MSC', 'DOST-VII', 'msc.seiskolar.example.test', 'Gina Sison', 38, 12, 40, 20, '#2E4057', '#F2B705', '1.00', '5.00', true, '3.00', ''),
  ('lpc', 'Liloan Polytechnic College', 'Liloan Polytechnic College', 'LPC', 'DOST-VII', 'lpc.seiskolar.example.test', '', 0, 0, 0, null, '#16365c', '#f2b705', '1.00', '5.00', true, '3.00', '')
on conflict (id) do nothing;

-- 3. Requirement names
insert into public.requirement_names (key, dost_name, school_name, instructions) values
  ('reg', 'Registration Form', 'Study Load', 'Download your Study Load from the student portal once you are enrolled, and file the whole page.'),
  ('grades', 'Certified Report of Grades', 'Certified True Copy of Grades', 'Ask the Registrar''s Office for a certified true copy, then scan or photograph the whole page, with the registrar''s signature and dry seal.')
on conflict (key) do nothing;

-- 4. Terms (including 2nd Semester AY 2025-2026 so scholars can inspect past term history)
insert into public.terms (id, school_id, name, type, dates, filing_opens, added_label, deadline, deadline_short, days_left_text, checklist) values
  ('citu-2026-1', 'citu', '1st Semester, AY 2026–2027', 'Semester', '10 Aug to 12 Dec 2026', '17 Aug', 'Added by CIT-U on 1 Aug', '30 September 2026', '30 Sep · 10 days left', '10 days left', '{"reg":{"enabled":true,"mandatory":true},"grades":{"enabled":true,"mandatory":true}}'::jsonb),
  ('citu-2025-2', 'citu', '2nd Semester, AY 2025–2026', 'Semester', '12 Jan to 22 May 2026', '19 Jan', 'Added by CIT-U on 5 Jan', '20 February 2026', '20 Feb · Closed', 'Closed', '{"reg":{"enabled":true,"mandatory":true},"grades":{"enabled":true,"mandatory":true}}'::jsonb),
  ('citu-2026-2', 'citu', '2nd Semester, AY 2026–2027', 'Semester', '11 Jan to 21 May 2027', '18 Jan', 'Added by CIT-U on 2 Sep', '', 'Not set yet', '', '{"reg":{"enabled":false,"mandatory":true},"grades":{"enabled":false,"mandatory":true}}'::jsonb),
  ('citu-2026-mid', 'citu', 'Mid-year, AY 2026–2027', 'Mid-year', '7 Jun to 23 Jul 2027', 'Not set', 'Added by CIT-U on 2 Sep', '', 'Not set yet', '', '{"reg":{"enabled":false,"mandatory":true},"grades":{"enabled":false,"mandatory":true}}'::jsonb),
  ('lsc-2026-1', 'lsc', '1st Semester, AY 2026–2027', 'Semester', '12 Aug to 15 Dec 2026', '19 Aug', 'Added by Lapu Science College on 4 Aug', '25 September 2026', '25 Sep · 5 days left', '5 days left', '{"reg":{"enabled":true,"mandatory":true},"grades":{"enabled":true,"mandatory":true}}'::jsonb),
  ('siit-2026-1', 'siit', '1st Trimester, AY 2026–2027', 'Trimester', '1 Aug to 14 Nov 2026', '10 Aug', 'Added by San Isidro Institute of Technology on 25 Jul', '18 September 2026', '18 Sep · 2 days past', '2 days past', '{"reg":{"enabled":true,"mandatory":true},"grades":{"enabled":true,"mandatory":true}}'::jsonb),
  ('msc-2026-1', 'msc', '1st Semester, AY 2026–2027', 'Semester', '24 Aug to 19 Dec 2026', '31 Aug', 'Added by Mabini State College on 18 Aug', '', 'no deadline set', '', '{"reg":{"enabled":true,"mandatory":true},"grades":{"enabled":true,"mandatory":true}}'::jsonb)
on conflict (id) do nothing;

-- 5. Seed real Supabase Auth accounts + public.profiles
do $$
declare
  v_seed record;
  v_uid uuid;
begin
  for v_seed in
    select * from (values
      ('bea.santiago@example.test', 'Bea Santiago', 'scholar', 'DOST-VII', 'citu', true),
      ('ruel.mendoza@example.test', 'Ruel Mendoza', 'coordinator', 'DOST-VII', 'citu', true),
      ('dina.flores@example.test', 'Dina Flores', 'coordinator', 'DOST-VII', 'lsc', true),
      ('ramil.ortega@example.test', 'Ramil Ortega', 'coordinator', 'DOST-VII', 'siit', true),
      ('gina.sison@example.test', 'Gina Sison', 'coordinator', 'DOST-VII', 'msc', true),
      ('ana.villareal@example.test', 'Ana Villareal', 'regional', 'DOST-VII', null, true),
      ('leo.bautista@example.test', 'Leo Bautista', 'regional', 'DOST-VII', null, true),
      ('grace.lim@example.test', 'Grace Lim', 'regional', 'DOST-VI', null, true),
      ('paolo.reyes@example.test', 'Paolo Reyes', 'central', 'Every region', null, true),
      ('mia.cortez@example.test', 'Mia Cortez', 'central', 'Every region', null, false),
      ('lara.domingo@example.test', 'Lara Domingo', 'admin', 'Every region', null, true),
      ('unassigned@example.test', 'New Scholar', 'unassigned', '', null, false)
    ) as t(email, full_name, role, region_code, school_id, signed_in)
  loop
    select id into v_uid from auth.users where lower(email) = lower(v_seed.email);
    if v_uid is null then
      v_uid := gen_random_uuid();
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        v_uid, 'authenticated', 'authenticated', lower(v_seed.email),
        extensions.crypt('Seiskolar2026!', extensions.gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', array['email'], 'user_role', v_seed.role),
        jsonb_build_object('full_name', v_seed.full_name),
        now(), now(), '', '', '', ''
      );
      insert into auth.identities (
        id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid(), v_uid, v_uid::text,
        jsonb_build_object('sub', v_uid::text, 'email', lower(v_seed.email), 'email_verified', true, 'phone_verified', false),
        'email', now(), now(), now()
      );
    end if;

    insert into public.profiles (id, email, full_name, role, region_code, school_id, active, signed_in)
    values (v_uid, lower(v_seed.email), v_seed.full_name, v_seed.role, v_seed.region_code, v_seed.school_id, true, v_seed.signed_in)
    on conflict (id) do nothing;
  end loop;
end $$;

-- 6. Scholars (including s-ramon, s-liza, s-joy referenced by filings)
insert into public.scholars (id, profile_id, name, email, scholar_number, school_id, school, award_year, year_level, programme, scholarship_type, signed_in, cleared) values
  ('s-bea', (select id from public.profiles where email = 'bea.santiago@example.test'), 'Bea Santiago', 'bea.santiago@example.test', '2024-07-00001', 'citu', 'CIT-U', '2024', '3rd year', 'BS Computer Science', 'RA 7687', true, false),
  ('s-jomar', null, 'Jomar Dela Cruz', 'jomar.delacruz@example.test', '2024-07-00002', 'citu', 'CIT-U', '2024', '3rd year', 'BS Electronics Engineering', 'RA 7687', true, true),
  ('s-kristine', null, 'Kristine Uy', 'kristine.uy@example.test', '2024-07-00003', 'citu', 'CIT-U', '2024', '3rd year', 'BS Chemical Engineering', 'Merit', true, true),
  ('s-nico', null, 'Nico Villamor', 'nico.villamor@example.test', '2023-07-00018', 'citu', 'CIT-U', '2023', '4th year', 'BS Mechanical Engineering', 'RA 7687', true, true),
  ('s-marites', null, 'Marites Ocampo', 'marites.ocampo@example.test', '2024-07-00041', 'lsc', 'Lapu Science College', '2024', '3rd year', 'BS Biology', 'RA 7687', true, true),
  ('s-aira', null, 'Aira Castillo', 'aira.castillo@example.test', '2025-07-00136', 'msc', 'Mabini State College', '2025', '2nd year', 'BS Mathematics', 'RA 7687', true, true),
  ('s-ella', null, 'Ella Ramos', 'ella.ramos@example.test', '2026-07-00112', 'citu', 'CIT-U', '2026', '1st year', 'BS Civil Engineering', 'RA 7687', false, false),
  ('s-ramon', null, 'Ramon Tan', 'ramon.tan@example.test', '2024-07-00019', 'siit', 'San Isidro Institute of Technology', '2024', '3rd year', 'BS Information Technology', 'RA 7687', true, false),
  ('s-liza', null, 'Liza Gomez', 'liza.gomez@example.test', '2024-07-00027', 'lsc', 'Lapu Science College', '2024', '3rd year', 'BS Biology', 'Merit', true, false),
  ('s-joy', null, 'Joy Pacaña', 'joy.pacana@example.test', '2025-07-00090', 'msc', 'Mabini State College', '2025', '2nd year', 'BS Civil Engineering', 'RA 7687', true, false)
on conflict (id) do nothing;

-- 7. Filings (current term + Bea's historical 2nd Sem AY 2025-2026 verified filings)
insert into public.filings (id, scholar_id, scholar_name, scholar_number, school_id, school_name, term, requirement_key, mandatory, state, claimed_by, filed_date, verified_date, deadline_label, cleared, doc_kind, file_name, file_size, return_reason, return_remarks, return_date, return_date_short, grade_lines, versions, history) values
  (
    'f-bea-reg', 's-bea', 'Bea Santiago', '2024-07-00001', 'citu', 'CIT-U', '1st Semester, AY 2026–2027', 'reg', true, 'verified', 'Ana Villareal', '14 Sep', '16 Sep', '10 days left', false, 'registration', 'santiago-study-load-2026-1.pdf', 'PDF · 1.4 MB', '', '', '', '',
    '[{"code":"CS 311","units":"3","grade":"4.50"},{"code":"CS 312","units":"3","grade":"4.20"},{"code":"MATH 301","units":"3","grade":"4.80"},{"code":"GE 105","units":"3","grade":"4.00"}]'::jsonb,
    '[{"version":1,"state":"verified","summary":"Filed 14 Sep · Verified 16 Sep","fileName":"santiago-study-load-2026-1.pdf"}]'::jsonb,
    '[{"when":"14 Sep, 10:12","who":"Bea Santiago · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started · file: none","after":"State: submitted · file: santiago-study-load-2026-1.pdf"},{"when":"16 Sep, 11:05","who":"Ana Villareal · Regional Office","what":"Verified it","stateChange":"Under review → Verified","before":"State: under_review · claimed by: Ana Villareal","after":"State: verified · claimed by: no one"}]'::jsonb
  ),
  (
    'f-bea-grades', 's-bea', 'Bea Santiago', '2024-07-00001', 'citu', 'CIT-U', '1st Semester, AY 2026–2027', 'grades', true, 'returned', '', '15 Sep', '', '10 days left', false, 'grades-cut', 'ctc-grades-v1.jpg', 'JPEG · 3.2 MB', 'Illegible', 'The bottom-right corner is cut off, so the last two subjects can''t be read.', '20 September', '20 Sep',
    '[{"code":"CS 311","units":"3","grade":"4.50"},{"code":"CS 312","units":"3","grade":"4.20"},{"code":"MATH 301","units":"3","grade":"4.80"},{"code":"GE 105","units":"3","grade":"4.00"}]'::jsonb,
    '[{"version":1,"state":"returned","summary":"Filed 15 Sep · Returned 20 Sep: illegible","fileName":"ctc-grades-v1.jpg"}]'::jsonb,
    '[{"when":"15 Sep, 14:02","who":"Bea Santiago · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started · file: none","after":"State: submitted · version: 1 · file: ctc-grades-v1.jpg"},{"when":"19 Sep, 09:15","who":"Ana Villareal · Regional Office","what":"Claimed it","stateChange":"Submitted → Under review","before":"State: submitted · claimed by: no one","after":"State: under_review · claimed by: Ana Villareal"},{"when":"20 Sep, 10:31","who":"Ana Villareal · Regional Office","what":"Returned it: illegible","stateChange":"Under review → Returned","before":"State: under_review · claimed by: Ana Villareal","after":"State: returned · claimed by: no one · reason: illegible"}]'::jsonb
  ),
  (
    'f-bea-2025-2-reg', 's-bea', 'Bea Santiago', '2024-07-00001', 'citu', 'CIT-U', '2nd Semester, AY 2025–2026', 'reg', true, 'verified', 'Ana Villareal', '25 Jan', '29 Jan', 'Closed', true, 'registration', 'santiago-study-load-2025-2.pdf', 'PDF · 1.2 MB', '', '', '', '',
    '[]'::jsonb,
    '[{"version":1,"state":"verified","summary":"Filed 25 Jan · Verified 29 Jan","fileName":"santiago-study-load-2025-2.pdf"}]'::jsonb,
    '[{"when":"25 Jan, 09:30","who":"Bea Santiago · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started","after":"State: submitted"},{"when":"29 Jan, 14:15","who":"Ana Villareal · Regional Office","what":"Verified it","stateChange":"Under review → Verified","before":"State: under_review","after":"State: verified"}]'::jsonb
  ),
  (
    'f-bea-2025-2-grades', 's-bea', 'Bea Santiago', '2024-07-00001', 'citu', 'CIT-U', '2nd Semester, AY 2025–2026', 'grades', true, 'verified', 'Ana Villareal', '08 Jun', '12 Jun', 'Closed', true, 'grades', 'santiago-ctc-grades-2025-2.pdf', 'PDF · 2.1 MB', '', '', '', '',
    '[{"code":"CS 221","units":"3","grade":"4.60"},{"code":"CS 222","units":"3","grade":"4.40"},{"code":"MATH 202","units":"3","grade":"4.30"},{"code":"PHYS 201","units":"4","grade":"4.10"}]'::jsonb,
    '[{"version":1,"state":"verified","summary":"Filed 08 Jun · Verified 12 Jun","fileName":"santiago-ctc-grades-2025-2.pdf"}]'::jsonb,
    '[{"when":"08 Jun, 11:00","who":"Bea Santiago · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started","after":"State: submitted"},{"when":"12 Jun, 10:22","who":"Ana Villareal · Regional Office","what":"Verified it","stateChange":"Under review → Verified","before":"State: under_review","after":"State: verified"}]'::jsonb
  ),
  (
    'f-ramon-reg', 's-ramon', 'Ramon Tan', '2024-07-00019', 'siit', 'San Isidro Institute of Technology', '1st Trimester, AY 2026–2027', 'reg', true, 'submitted', '', '2 Sep', '', '2 days past', false, 'registration', 'tan-reg-form.pdf', 'PDF · 1.1 MB', '', '', '', '',
    '[{"code":"IT 301","units":"3","grade":"88"},{"code":"IT 302","units":"3","grade":"91"},{"code":"MATH 204","units":"3","grade":"86"}]'::jsonb,
    '[{"version":1,"state":"submitted","summary":"Filed 2 Sep · Waiting for DOST-VII","fileName":"tan-reg-form.pdf"}]'::jsonb,
    '[{"when":"2 Sep, 11:20","who":"Ramon Tan · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started","after":"State: submitted · version: 1"}]'::jsonb
  ),
  (
    'f-liza-grades', 's-liza', 'Liza Gomez', '2024-07-00027', 'lsc', 'Lapu Science College', '1st Semester, AY 2026–2027', 'grades', true, 'under_review', 'Leo Bautista', '9 Sep', '', '5 days left', false, 'grades', 'gomez-grades.pdf', 'PDF · 2.4 MB', '', '', '', '',
    '[{"code":"BIO 310","units":"4","grade":"1.75"},{"code":"CHEM 305","units":"4","grade":"2.00"},{"code":"ENG 201","units":"3","grade":"1.50"}]'::jsonb,
    '[{"version":1,"state":"under_review","summary":"Filed 9 Sep · Under review by Leo Bautista","fileName":"gomez-grades.pdf"}]'::jsonb,
    '[{"when":"9 Sep, 15:40","who":"Liza Gomez · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started","after":"State: submitted · version: 1"},{"when":"12 Sep, 09:05","who":"Leo Bautista · Regional Office","what":"Claimed it","stateChange":"Submitted → Under review","before":"State: submitted · claimed by: no one","after":"State: under_review · claimed by: Leo Bautista"}]'::jsonb
  ),
  (
    'f-jomar-reg', 's-jomar', 'Jomar Dela Cruz', '2024-07-00002', 'citu', 'CIT-U', '1st Semester, AY 2026–2027', 'reg', true, 'submitted', '', '16 Sep', '', '10 days left', false, 'registration', 'delacruz-study-load.pdf', 'PDF · 1.8 MB', '', '', '', '',
    '[{"code":"ECE 311","units":"3","grade":"4.10"},{"code":"ECE 312","units":"3","grade":"4.30"},{"code":"MATH 302","units":"3","grade":"4.00"}]'::jsonb,
    '[{"version":1,"state":"submitted","summary":"Filed 16 Sep · Waiting for DOST-VII","fileName":"delacruz-study-load.pdf"}]'::jsonb,
    '[{"when":"16 Sep, 13:18","who":"Jomar Dela Cruz · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started","after":"State: submitted · version: 1"}]'::jsonb
  ),
  (
    'f-joy-reg', 's-joy', 'Joy Pacaña', '2025-07-00090', 'msc', 'Mabini State College', '1st Semester, AY 2026–2027', 'reg', true, 'submitted', '', '18 Sep', '', 'No deadline set', false, 'registration', 'pacana-reg.jpg', 'JPEG · 2.1 MB', '', '', '', '',
    '[{"code":"CE 211","units":"3","grade":"3.90"},{"code":"CE 212","units":"3","grade":"4.00"}]'::jsonb,
    '[{"version":1,"state":"submitted","summary":"Filed 18 Sep · Waiting for DOST-VII","fileName":"pacana-reg.jpg"}]'::jsonb,
    '[{"when":"18 Sep, 16:04","who":"Joy Pacaña · Scholar","what":"Filed version 1","stateChange":"Not started → Submitted","before":"State: not_started","after":"State: submitted · version: 1"}]'::jsonb
  )
on conflict (id) do nothing;

-- 8. Release batches
insert into public.release_batches (id, region, term, started_meta, sent_date, approved_date, approved_by, released_date, status, total_count, benefits, return_reason, scholars, taken_off) values
  ('VII-2026-014', 'DOST-VII', '1st Semester, AY 2026–2027', 'started 18 Sep by Ana Villareal', '', '', '', '', 'draft', 46, '["Monthly living allowance"]'::jsonb, '',
    '[{"id":"s-jomar","name":"Jomar Dela Cruz","school":"CIT-U","scholarNumber":"2024-07-00002","amount":"₱32,000","removed":false,"removeReason":""},{"id":"s-marites","name":"Marites Ocampo","school":"Lapu Science College","scholarNumber":"2024-07-00041","amount":"₱32,000","removed":false,"removeReason":""},{"id":"s-carlo","name":"Carlo Abellana","school":"San Isidro Institute of Technology","scholarNumber":"2024-07-00063","amount":"₱40,000","removed":false,"removeReason":""}]'::jsonb,
    '[{"name":"Kristine Uy","school":"CIT-U","when":"19 Sep","reason":"Amount still being confirmed with the school."}]'::jsonb
  ),
  ('VII-2026-013', 'DOST-VII', 'AY 2026–2027', 'sent 16 Sep by Ana Villareal', '16 Sep', '', '', '', 'returned', 40, '["Learning materials and connectivity"]'::jsonb,
    'The amounts for Jomar Dela Cruz and Nico Villamor don''t match the rate for their award year.',
    '[{"id":"s-jomar","name":"Jomar Dela Cruz","school":"CIT-U","scholarNumber":"2024-07-00002","amount":"₱12,000","removed":false,"removeReason":""},{"id":"s-nico","name":"Nico Villamor","school":"CIT-U","scholarNumber":"2023-07-00018","amount":"₱12,000","removed":false,"removeReason":""},{"id":"s-bea","name":"Bea Santiago","school":"CIT-U","scholarNumber":"2024-07-00001","amount":"₱10,000","removed":false,"removeReason":""}]'::jsonb,
    '[]'::jsonb
  ),
  ('VI-2026-022', 'DOST-VI', '1st Semester, AY 2026–2027', 'sent 12 Sep by Grace Lim, DOST-VI', '12 Sep', '15 Sep', 'Paolo Reyes', '', 'approved', 58, '["Monthly living allowance"]'::jsonb, '',
    '[{"id":"s-vi-1","name":"Marco Villanueva","school":"West Visayas State University","scholarNumber":"2024-06-00014","amount":"₱32,000","removed":false,"removeReason":""},{"id":"s-vi-2","name":"Tricia Solis","school":"University of Iloilo","scholarNumber":"2024-06-00039","amount":"₱32,000","removed":false,"removeReason":""}]'::jsonb,
    '[]'::jsonb
  ),
  ('X-2026-009', 'DOST-X', '1st Semester, AY 2026–2027', 'sent 18 Sep by DOST-X', '18 Sep', '', '', '', 'sent', 31, '["Learning materials and connectivity"]'::jsonb, '',
    '[{"id":"s-x-1","name":"Hannah Quinto","school":"Xavier University","scholarNumber":"2024-10-00008","amount":"₱10,000","removed":false,"removeReason":""}]'::jsonb,
    '[]'::jsonb
  ),
  ('VII-2026-011', 'DOST-VII', '2nd Semester, AY 2025–2026', 'sent 30 Jun by Ana Villareal', '30 Jun', '10 Jul', 'Paolo Reyes', '14 July 2026', 'released', 52, '["Monthly living allowance","Learning materials and connectivity"]'::jsonb, '',
    '[{"id":"s-bea","name":"Bea Santiago","school":"CIT-U","scholarNumber":"2024-07-00001","amount":"₱50,000","removed":false,"removeReason":""}]'::jsonb,
    '[]'::jsonb
  )
on conflict (id) do nothing;

-- 9. Remittances
insert into public.remittances (id, number, school_id, school_name, term, sent_date, amount, scholar_count, proof_label, status, dispute_date, dispute_reason, scholars, credited_total_base) values
  ('2026-09-0412', 'LDDAP-ADA 2026-09-0412', 'citu', 'CIT-U', '1st Semester, AY 2026–2027', '3 Sep', '₱920,000', 46, 'LDDAP-ADA, 2 pages', 'sent', '', '',
    '[{"id":"s-jomar","name":"Jomar Dela Cruz","scholarNumber":"2024-07-00002","creditedDate":""},{"id":"s-kristine","name":"Kristine Uy","scholarNumber":"2024-07-00003","creditedDate":""},{"id":"s-bea","name":"Bea Santiago","scholarNumber":"2024-07-00001","creditedDate":""}]'::jsonb, 0),
  ('2026-09-0398', 'LDDAP-ADA 2026-09-0398', 'lsc', 'Lapu Science College', '1st Semester, AY 2026–2027', '2 Sep', '₱540,000', 27, 'LDDAP-ADA, 1 page', 'disputed', '6 Sep', 'Three scholars on our billing are not on the list.',
    '[{"id":"s-marites","name":"Marites Ocampo","scholarNumber":"2024-07-00041","creditedDate":""}]'::jsonb, 0),
  ('2026-09-0351', 'LDDAP-ADA 2026-09-0351', 'siit', 'San Isidro Institute of Technology', '1st Trimester, AY 2026–2027', '1 Sep', '₱800,000', 40, 'LDDAP-ADA, 2 pages', 'received', '', '', '[]'::jsonb, 31),
  ('2026-09-0344', 'LDDAP-ADA 2026-09-0344', 'msc', 'Mabini State College', '1st Semester, AY 2026–2027', '18 Sep', '₱480,000', 24, 'LDDAP-ADA, 1 page', 'settled', '', '', '[]'::jsonb, 24),
  ('2026-06-0187', 'LDDAP-ADA 2026-06-0187', 'citu', 'CIT-U', '2nd Semester, AY 2025–2026', '12 Jun', '₱900,000', 45, 'LDDAP-ADA, 2 pages', 'settled', '', '', '[]'::jsonb, 45),
  ('2026-01-0033', 'LDDAP-ADA 2026-01-0033', 'citu', 'CIT-U', '1st Semester, AY 2025–2026', '15 Jan', '₱880,000', 44, 'LDDAP-ADA, 2 pages', 'settled', '', '', '[]'::jsonb, 44)
on conflict (id) do nothing;

-- 10. Benefits, rules, scholar overrides, proposals, transfers
insert into public.benefits (id, name, ceiling, frequency, basis) values
  ('b-tuition', 'Tuition and other school fees', '₱40,000', 'Each academic year', 'Agreement §VI'),
  ('b-living', 'Monthly living allowance', '₱8,000', 'Monthly', 'Agreement §VI'),
  ('b-learning', 'Learning materials and connectivity', '₱10,000', 'Each academic year', 'Agreement §VI'),
  ('b-clothing', 'Clothing allowance', '₱1,000', 'Once', 'Agreement §VI'),
  ('b-thesis', 'Thesis allowance', '₱10,000', 'On an event: the thesis', 'Agreement §VI'),
  ('b-transport', 'Transportation allowance', '₱5,000', 'Each academic year', 'Agreement §VI')
on conflict (id) do nothing;

insert into public.benefit_rules (id, title, summary) values
  ('r-2024-ra7687', 'Award year 2024 · RA 7687', 'Tuition and other school fees, Monthly living allowance, Learning materials and connectivity · Clothing allowance: 1st semester of 1st year only · Thesis allowance: final year · Transportation allowance: studying outside the home province or region'),
  ('r-2024-merit', 'Award year 2024 · Merit', 'The same six, with the same conditions')
on conflict (id) do nothing;

insert into public.scholar_benefit_overrides (id, scholar_name, meta, from_rule, overrides) values
  ('s-nico', 'Nico Villamor', 'CIT-U · 2023-07-00018 · award year 2023 · RA 7687',
    '["Tuition and other school fees","Monthly living allowance","Learning materials and connectivity"]'::jsonb,
    '[{"id":"ov-1","name":"Thesis allowance","note":"12 Sep, Paolo Reyes: “The programme''s thesis falls in 4th year, a year before its final year.”"}]'::jsonb)
on conflict (id) do nothing;

insert into public.proposals (id, title, region, proposed_by, sent_date, kind, target, change, reason, status, decision_reason, decision_date) values
  ('p-1', 'Joy Pacaña: remove Monthly living allowance', 'DOST-VII', 'Ana Villareal, DOST-VII', '17 Sep', 'One scholar''s benefits', 'Joy Pacaña · Mabini State College · 2025-07-00090', 'Remove Monthly living allowance', 'On an approved leave of absence this semester.', 'pending', '', ''),
  ('p-2', 'Learning materials and connectivity: paid each term', 'DOST-VII', 'Ana Villareal, DOST-VII', '11 Sep', 'A benefit', 'Learning materials and connectivity', 'Change how often paid: Each term (₱5,000 per term)', 'Aligns connectivity support with semestral enrolment.', 'pending', '', ''),
  ('p-3', 'Transportation allowance: ceiling ₱6,000', 'DOST-X', 'DOST-X Regional Office', '19 Sep', 'A benefit', 'Transportation allowance', 'Raise ceiling from ₱5,000 to ₱6,000', 'Updated inter-island ferry and bus fares for AY 2026–2027.', 'pending', '', ''),
  ('p-4', 'Carlo Abellana: add Transportation allowance', 'DOST-VII', 'Ana Villareal, DOST-VII', '5 Sep', 'One scholar''s benefits', 'Carlo Abellana · San Isidro Institute of Technology · 2024-07-00063', 'Add Transportation allowance', 'Travels daily from neighbouring municipality.', 'rejected', 'Home region is Central Visayas, the same as the school''s.', '9 Sep'),
  ('p-5', 'Nico Villamor: add Thesis allowance', 'DOST-VII', 'Ana Villareal, DOST-VII', '10 Sep', 'One scholar''s benefits', 'Nico Villamor · CIT-U · 2023-07-00018', 'Add Thesis allowance', 'The programme''s thesis falls in 4th year, a year before its final year.', 'approved', '', '12 Sep')
on conflict (id) do nothing;

insert into public.transfers (scholar, detail)
select * from (values
  ('Ramon Tan', 'Mabini State College to San Isidro Institute of Technology · 4 Aug 2026'),
  ('Liza Gomez', 'CIT-U to Lapu Science College · 9 Jan 2026')
) as v(scholar, detail)
where not exists (select 1 from public.transfers);

-- 11. Initial append-only Audit Logs
insert into public.audit_logs (actor_name, actor_role, action, entity_type, entity_id, summary, before_state, after_state)
select * from (values
  ('Lara Domingo', 'admin', 'ACCOUNT_PROVISIONED', 'profile', 'mia.cortez@example.test', 'Created Central Office account for Mia Cortez', 'none', 'role: central · active: true'),
  ('Ana Villareal', 'regional', 'FILING_RETURNED', 'filing', 'f-bea-grades', 'Returned Bea Santiago Certified Report of Grades (Illegible)', 'state: under_review', 'state: returned · reason: Illegible'),
  ('Paolo Reyes', 'central', 'BATCH_APPROVED', 'release_batch', 'VI-2026-022', 'Approved DOST-VI release batch VI-2026-022 (58 scholars)', 'status: sent', 'status: approved'),
  ('Ana Villareal', 'regional', 'FILING_VERIFIED', 'filing', 'f-bea-reg', 'Verified Bea Santiago Registration Form (v1)', 'state: under_review', 'state: verified'),
  ('Paolo Reyes', 'central', 'PROPOSAL_APPROVED', 'proposal', 'p-5', 'Approved Thesis allowance override for Nico Villamor', 'status: pending', 'status: approved')
) as v(actor_name, actor_role, action, entity_type, entity_id, summary, before_state, after_state)
where not exists (select 1 from public.audit_logs);
