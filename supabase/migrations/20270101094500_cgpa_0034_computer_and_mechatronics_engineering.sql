-- 0034: Computer Engineering and Mechatronics Engineering, two departments of the
-- Engineering faculty that curriculum/faculties.json had listed as pending.
-- Course lists follow the shape the other engineering departments use: the shared
-- engineering core, then the specialist courses named in the NUC CCMAS programmes
-- (Michael Okpara University of Agriculture for Computer Engineering, University of
-- Benin for Mechatronics Engineering). Safe to apply twice.

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Computer Engineering', 'computer-engineering' from cgpa.faculties f where f.slug = 'engineering'
on conflict (faculty_id, slug) do nothing;

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, null, v.kind,
       lower(regexp_replace(v.name, '[^a-zA-Z0-9]+', '-', 'g')), 'approved'
from (values
  (1, 'Engineering Mathematics I', 'core'),
  (1, 'Engineering Drawing', 'core'),
  (1, 'Introduction to Engineering', 'core'),
  (2, 'Engineering Mathematics II', 'core'),
  (2, 'Mechanics of Solids', 'core'),
  (2, 'Thermodynamics', 'core'),
  (3, 'Circuit Theory', 'core'),
  (3, 'Digital System Design', 'core'),
  (3, 'Algorithms and Data Structures', 'core'),
  (4, 'Microprocessors and Microcontrollers', 'core'),
  (4, 'Operating Systems', 'core'),
  (4, 'Software Engineering', 'core'),
  (5, 'Computer Architecture', 'core'),
  (5, 'Computer Networks', 'core'),
  (5, 'Digital Signal Processing', 'core'),
  (5, 'Final Year Project', 'core')
) as v(year, name, kind)
join cgpa.faculties f on f.slug = 'engineering'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'computer-engineering'
on conflict (department_id, slug) do nothing;

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Mechatronics Engineering', 'mechatronics-engineering' from cgpa.faculties f where f.slug = 'engineering'
on conflict (faculty_id, slug) do nothing;

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, null, v.kind,
       lower(regexp_replace(v.name, '[^a-zA-Z0-9]+', '-', 'g')), 'approved'
from (values
  (1, 'Engineering Mathematics I', 'core'),
  (1, 'Engineering Drawing', 'core'),
  (1, 'Introduction to Engineering', 'core'),
  (2, 'Engineering Mathematics II', 'core'),
  (2, 'Mechanics of Solids', 'core'),
  (2, 'Thermodynamics', 'core'),
  (3, 'Circuit Theory', 'core'),
  (3, 'Signals and Systems', 'core'),
  (3, 'Electromechanical Devices', 'core'),
  (4, 'Sensors and Actuators', 'core'),
  (4, 'Measurement and Instrumentation', 'core'),
  (4, 'Control Engineering', 'core'),
  (5, 'Digital Systems and PLCs', 'core'),
  (5, 'Introduction to Robotics', 'core'),
  (5, 'Computer Aided Manufacturing', 'core'),
  (5, 'Final Year Project', 'core')
) as v(year, name, kind)
join cgpa.faculties f on f.slug = 'engineering'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'mechatronics-engineering'
on conflict (department_id, slug) do nothing;

do $$
declare n integer;
begin
  select count(*) into n from cgpa.courses c
    join cgpa.departments d on d.id = c.department_id
    join cgpa.faculties f on f.id = d.faculty_id
   where f.slug = 'engineering' and d.slug in ('computer-engineering','mechatronics-engineering');
  if n <> 32 then
    raise exception 'the two new engineering departments should hold % courses, found %', 32, n;
  end if;
end $$;
