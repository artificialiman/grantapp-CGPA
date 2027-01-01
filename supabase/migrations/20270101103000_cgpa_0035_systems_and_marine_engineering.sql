-- 0035: Systems Engineering and Marine Engineering, two more departments of the
-- Engineering faculty. Marine follows the University of Benin MRE structure; Systems
-- carries only the SSG courses that could be sourced, and is short on purpose
-- (see curriculum/systems-engineering.txt). Safe to apply twice.

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Systems Engineering', 'systems-engineering' from cgpa.faculties f where f.slug = 'engineering'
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
  (4, 'Mechatronics and Robotics', 'core'),
  (5, 'Design Simulation, Analysis and Optimisation', 'core'),
  (5, 'Final Year Project', 'core')
) as v(year, name, kind)
join cgpa.faculties f on f.slug = 'engineering'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'systems-engineering'
on conflict (department_id, slug) do nothing;

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Marine Engineering', 'marine-engineering' from cgpa.faculties f where f.slug = 'engineering'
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
  (2, 'Marine Engineering Practice', 'core'),
  (3, 'Naval Architecture I', 'core'),
  (3, 'Introduction to Marine Engineering Technologies', 'core'),
  (3, 'Marine Steam and Gas Turbines', 'core'),
  (3, 'Navigation and Meteorology', 'core'),
  (4, 'Naval Architecture II', 'core'),
  (4, 'Ship Design I', 'core'),
  (4, 'Ship Structure and Strength', 'core'),
  (4, 'Marine Auxiliary Machinery', 'core'),
  (5, 'Final Year Project', 'core')
) as v(year, name, kind)
join cgpa.faculties f on f.slug = 'engineering'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'marine-engineering'
on conflict (department_id, slug) do nothing;

do $$
declare n integer;
begin
  select count(*) into n from cgpa.courses c
    join cgpa.departments d on d.id = c.department_id
    join cgpa.faculties f on f.id = d.faculty_id
   where f.slug = 'engineering' and d.slug in ('systems-engineering','marine-engineering');
  if n <> 25 then
    raise exception 'the two new engineering departments should hold % courses, found %', 25, n;
  end if;
end $$;
