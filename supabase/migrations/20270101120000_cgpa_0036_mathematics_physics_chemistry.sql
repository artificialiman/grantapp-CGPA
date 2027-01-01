-- 0036: Mathematics, Physics and Chemistry, three departments of the Science faculty.
-- Year 1 is the shared NUC CCMAS science core every Science department carries; the
-- upper years follow the sources named in curriculum/. Safe to apply twice.

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Mathematics', 'mathematics' from cgpa.faculties f where f.slug = 'science'
on conflict (faculty_id, slug) do nothing;

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, v.code, 'core', lower(v.code), 'approved'
from (values
  (1, 'Elementary Mathematics I', 'MTH101'),
  (1, 'Elementary Mathematics II', 'MTH102'),
  (1, 'General Physics I', 'PHY101'),
  (1, 'General Physics II', 'PHY102'),
  (1, 'General Practical Physics I', 'PHY107'),
  (1, 'General Practical Physics II', 'PHY108'),
  (1, 'General Chemistry I', 'CHM101'),
  (1, 'General Chemistry II', 'CHM102'),
  (1, 'General Practical Chemistry I', 'CHM107'),
  (1, 'General Practical Chemistry II', 'CHM108'),
  (1, 'General Biology I', 'BIO101'),
  (1, 'General Biology II', 'BIO102'),
  (1, 'General Practical Biology I', 'BIO107'),
  (1, 'General Practical Biology II', 'BIO108'),
  (1, 'Introduction to Computing Sciences', 'COS101'),
  (2, 'Mathematical Methods I', 'MTH201'),
  (2, 'Elementary Differential Equations', 'MTH202'),
  (2, 'Number Theory', 'MTH223'),
  (2, 'Introduction to Numerical Analysis', 'MTH209'),
  (3, 'Optimization Theory', 'MTH309'),
  (3, 'Analytical Dynamics I', 'MTH315'),
  (3, 'Real Analysis', 'MTH341'),
  (4, 'General Topology I', 'MTH401'),
  (4, 'Measure Theory and Integration', 'MTH411'),
  (4, 'Partial Differential Equations', 'MTH422'),
  (4, 'Project', 'MTH499')
) as v(year, name, code)
join cgpa.faculties f on f.slug = 'science'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'mathematics'
on conflict (department_id, slug) do nothing;

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Physics', 'physics' from cgpa.faculties f where f.slug = 'science'
on conflict (faculty_id, slug) do nothing;

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, v.code, 'core', lower(v.code), 'approved'
from (values
  (1, 'Elementary Mathematics I', 'MTH101'),
  (1, 'Elementary Mathematics II', 'MTH102'),
  (1, 'General Physics I', 'PHY101'),
  (1, 'General Physics II', 'PHY102'),
  (1, 'General Practical Physics I', 'PHY107'),
  (1, 'General Practical Physics II', 'PHY108'),
  (1, 'General Chemistry I', 'CHM101'),
  (1, 'General Chemistry II', 'CHM102'),
  (1, 'General Practical Chemistry I', 'CHM107'),
  (1, 'General Practical Chemistry II', 'CHM108'),
  (1, 'General Biology I', 'BIO101'),
  (1, 'General Biology II', 'BIO102'),
  (1, 'General Practical Biology I', 'BIO107'),
  (1, 'General Practical Biology II', 'BIO108'),
  (1, 'Introduction to Computing Sciences', 'COS101'),
  (2, 'Elementary Modern Physics', 'PHY201'),
  (2, 'Experimental Physics III', 'PHY207'),
  (2, 'Classical Physics I', 'PHY213'),
  (2, 'Classical Physics II (Electrodynamics)', 'PHY214'),
  (3, 'Analytical Mechanics I', 'PHY301'),
  (3, 'Electromagnetism', 'PHY303'),
  (3, 'Quantum Physics', 'PHY305'),
  (3, 'Statistical and Thermal Physics', 'PHY306'),
  (4, 'Quantum Mechanics I', 'PHY401'),
  (4, 'Mathematical Methods in Physics I', 'PHY403'),
  (4, 'Industrial Training (SIWES)', 'PHY499')
) as v(year, name, code)
join cgpa.faculties f on f.slug = 'science'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'physics'
on conflict (department_id, slug) do nothing;

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Chemistry', 'chemistry' from cgpa.faculties f where f.slug = 'science'
on conflict (faculty_id, slug) do nothing;

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, v.code, 'core', lower(v.code), 'approved'
from (values
  (1, 'Elementary Mathematics I', 'MTH101'),
  (1, 'Elementary Mathematics II', 'MTH102'),
  (1, 'General Physics I', 'PHY101'),
  (1, 'General Physics II', 'PHY102'),
  (1, 'General Practical Physics I', 'PHY107'),
  (1, 'General Practical Physics II', 'PHY108'),
  (1, 'General Chemistry I', 'CHM101'),
  (1, 'General Chemistry II', 'CHM102'),
  (1, 'General Practical Chemistry I', 'CHM107'),
  (1, 'General Practical Chemistry II', 'CHM108'),
  (1, 'General Biology I', 'BIO101'),
  (1, 'General Biology II', 'BIO102'),
  (1, 'General Practical Biology I', 'BIO107'),
  (1, 'General Practical Biology II', 'BIO108'),
  (1, 'Introduction to Computing Sciences', 'COS101'),
  (2, 'Organic Chemistry I', 'CHM202'),
  (2, 'Physical Chemistry I', 'CHM205'),
  (2, 'Inorganic Chemistry I', 'CHM207'),
  (2, 'Experimental Physical and Inorganic Chemistry', 'CHM291'),
  (2, 'Experimental Physical and Organic Chemistry', 'CHM292'),
  (3, 'Inorganic Chemistry II', 'CHM301'),
  (3, 'Organic Chemistry II', 'CHM303'),
  (3, 'Atomic and Molecular Structure and Symmetry', 'CHM305'),
  (3, 'Polymer Chemistry', 'CHM307'),
  (4, 'Instrumental Analytical Methods', 'CHM401'),
  (4, 'Research Project', 'CHM411')
) as v(year, name, code)
join cgpa.faculties f on f.slug = 'science'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'chemistry'
on conflict (department_id, slug) do nothing;

do $$
declare n integer;
begin
  select count(*) into n from cgpa.courses c
    join cgpa.departments d on d.id = c.department_id
    join cgpa.faculties f on f.id = d.faculty_id
   where f.slug = 'science' and d.slug in ('mathematics','physics','chemistry');
  if n <> 78 then
    raise exception 'the three new science departments should hold % courses, found %', 78, n;
  end if;
end $$;
