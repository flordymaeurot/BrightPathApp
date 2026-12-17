-- BrightPath demo data. Run AFTER schema.sql and after creating the three demo users
-- (student@test.com, trixie@test.com, admin@brightpath.com) in Authentication > Users.

-- Admin
update public.profiles set role = 'admin', name = 'Administrator' where email = 'admin@brightpath.com';

-- Demo student
update public.profiles set name = 'Student' where email = 'student@test.com';
update public.student_details set grade_level = 'Grade 10', school = 'BrightPath High'
where id = (select id from public.profiles where email = 'student@test.com');

-- Demo tutor with a login (Ms. Trixie)
update public.profiles set role = 'tutor', name = 'Ms. Trixie Morales' where email = 'trixie@test.com';
delete from public.student_details where id = (select id from public.profiles where email = 'trixie@test.com');

insert into public.tutors (account_id, name, subject, topic, rating, reviews, price, emoji, status, about, expertise)
select p.id, 'Ms. Trixie Morales', 'Math', 'Algebra', '4.9', 120, 250, '👩‍🏫', 'approved',
       'Enjoys helping students master math with over 8 years of experience. Specializes in Algebra and Calculus.',
       array['Algebra','Calculus','Statistics']
from public.profiles p
where p.email = 'trixie@test.com'
  and not exists (select 1 from public.tutors t where t.account_id = p.id);

-- Demo tutors without a login
insert into public.tutors (name, subject, topic, rating, reviews, price, emoji, status, about, expertise)
select * from (values
  ('Mr. John Doe', 'Science', 'Physics', '4.8', 95, 230, '👨‍🔬', 'approved',
   'Physics tutor who makes tough concepts simple using real-life examples and experiments.',
   array['Physics','Chemistry','General Science']),
  ('Ms. Ana Reyes', 'English', 'Reading & Writing', '4.7', 78, 200, '👩‍🎓', 'approved',
   'Helps students improve grammar, reading comprehension and essay writing.',
   array['Grammar','Essay Writing','Reading'])
) as v(name, subject, topic, rating, reviews, price, emoji, status, about, expertise)
where not exists (select 1 from public.tutors t where t.name = v.name);
