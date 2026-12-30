-- 0030: Medical Physics follows the national table (NUC CCMAS, Sciences, 2023, B.Sc. Medical Physics, pages 446 to 481): five years.
-- Adds the 30 national courses the department lacked. The ten earlier rows had all been put in year 4 from a postgraduate list; they
-- keep their ids, slugs, questions and anybody's record, and only their year and kind change. Safe to apply twice.

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, v.code, v.kind,
       lower(regexp_replace(v.code, '[^a-zA-Z0-9]+', '-', 'g')), 'approved'
from (values
  (1, 'Introduction to Computing Sciences', 'COS101', 'core'),
  (1, 'General Physics III', 'PHY103', 'core'),
  (1, 'General Physics IV', 'PHY104', 'core'),
  (2, 'Computer Programming I', 'COS201', 'core'),
  (2, 'Elementary Differential Equations', 'MTH202', 'core'),
  (2, 'Systemic and Functional Anatomy', 'ANA211', 'core'),
  (2, 'Elementary Modern Physics', 'PHY201', 'core'),
  (2, 'Energy and Environment', 'PHY206', 'core'),
  (2, 'Experimental Physics III', 'PHY207', 'core'),
  (2, 'Experimental Physics IV', 'PHY208', 'core'),
  (2, 'Workshop Practice', 'PHY211', 'core'),
  (2, 'Classical Physics I', 'PHY213', 'core'),
  (2, 'Classical Physics II (Electrodynamics)', 'PHY214', 'core'),
  (3, 'Analytical Mechanics I', 'PHY301', 'core'),
  (3, 'Electromagnetism', 'PHY303', 'core'),
  (3, 'Electromagnetic Waves and Optics', 'PHY304', 'core'),
  (3, 'Quantum Physics', 'PHY305', 'core'),
  (3, 'Statistical and Thermal Physics', 'PHY306', 'core'),
  (3, 'Introduction to Special Theory of Relativity', 'PHY325', 'core'),
  (3, 'Medical Physics Practical', 'MPH323', 'core'),
  (3, 'Medical Imaging', 'MPH326', 'core'),
  (3, 'Neuroanatomy', 'ANA301', 'core'),
  (4, 'Quantum Mechanics I', 'PHY401', 'core'),
  (4, 'Mathematical Methods in Physics I', 'PHY403', 'core'),
  (4, 'Industrial Training (SIWES)', 'PHY499', 'core'),
  (5, 'Biophysics I', 'PHY514', 'core'),
  (5, 'Atomic and Molecular Spectroscopy', 'PHY518', 'core'),
  (5, 'Medical Nuclear Physics', 'PHY530', 'core'),
  (5, 'Applications Software and Programming for Medical Physics', 'MPH525', 'core'),
  (5, 'Research Project', 'MPH555', 'core')
) as v(year, name, code, kind)
join cgpa.faculties f on f.slug = 'science'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'medical-physics'
on conflict (department_id, slug) do nothing;

update cgpa.courses c
set year = v.year, kind = v.kind
from (values
  ('medical-instrumentation', 4, 'elective'),
  ('non-ionizing-radiation', 4, 'elective'),
  ('physiology-and-anatomy-for-medical-physics', 4, 'elective'),
  ('radiation-detection-and-dosimetry', 4, 'elective'),
  ('radiation-protection', 4, 'elective'),
  ('fundamentals-of-nuclear-physics', 5, 'core'),
  ('nuclear-application-in-medicine-industry-and-research', 5, 'elective'),
  ('physics-of-diagnostic-radiology', 5, 'elective'),
  ('physics-of-therapeutic-radiology', 5, 'elective'),
  ('radiobiology', 5, 'core')
) as v(slug, year, kind), cgpa.departments d, cgpa.faculties f
where d.id = c.department_id and f.id = d.faculty_id
  and f.slug = 'science' and d.slug = 'medical-physics' and c.slug = v.slug
  and (c.year, c.kind) is distinct from (v.year, v.kind);
