-- M1 seed: exam formats. Every row stays verify_before_launch = true until the
-- owner confirms counts, timing, and weighting against current official guides.
-- NOT VERIFIED against a live project.

insert into public.exams (name, verify_before_launch) values
  ('NSW Selective', true),
  ('NSW OC', true),
  ('NAPLAN', true),
  ('WA ASET', true)
on conflict (name) do nothing;

insert into public.sections (exam_id, name, question_count, time_minutes, weight_note, position, verify_before_launch)
select e.id, s.name, s.question_count, s.time_minutes, s.weight_note, s.position, true
from public.exams e
join (values
  ('NSW Selective', 'Reading', null, null, 'Equal weighting across components. Verify before launch.', 1),
  ('NSW Selective', 'Mathematical Reasoning', null, null, 'Equal weighting across components. Verify before launch.', 2),
  ('NSW Selective', 'Thinking Skills', null, null, 'Equal weighting across components. Verify before launch.', 3),
  ('NSW Selective', 'Writing', null, null, 'Equal weighting across components. Verify before launch.', 4),
  ('NSW OC', 'Reading', 14, 40, null, 1),
  ('NSW OC', 'Mathematical Reasoning', 35, 40, null, 2),
  ('NSW OC', 'Thinking Skills', 30, 30, null, 3),
  ('NAPLAN', 'Writing', null, null, 'Years 3, 5, 7, 9. Verify timing before launch.', 1),
  ('NAPLAN', 'Reading', null, null, 'Years 3, 5, 7, 9. Verify timing before launch.', 2),
  ('NAPLAN', 'Conventions of Language', null, null, 'Years 3, 5, 7, 9. Verify timing before launch.', 3),
  ('NAPLAN', 'Numeracy', null, null, 'Years 3, 5, 7, 9. Verify timing before launch.', 4),
  ('WA ASET', 'Component 1', null, null, 'Four ACER components including writing. Owner to name each component. Verify before launch.', 1),
  ('WA ASET', 'Component 2', null, null, 'Four ACER components including writing. Owner to name each component. Verify before launch.', 2),
  ('WA ASET', 'Component 3', null, null, 'Four ACER components including writing. Owner to name each component. Verify before launch.', 3),
  ('WA ASET', 'Writing', null, null, 'Four ACER components including writing. Verify before launch.', 4)
) as s(exam_name, name, question_count, time_minutes, weight_note, position)
  on s.exam_name = e.name
on conflict (exam_id, name) do nothing;

insert into public.skills (slug, name, subject) values
  ('reading', 'Reading', 'Reading'),
  ('writing', 'Writing', 'Writing'),
  ('numeracy', 'Numeracy', 'Numeracy'),
  ('language-conventions', 'Language Conventions', 'Language Conventions'),
  ('reasoning', 'Reasoning', 'Reasoning'),
  ('science', 'Science', 'Science'),
  ('vocabulary', 'Vocabulary', 'Vocabulary')
on conflict (slug) do nothing;
