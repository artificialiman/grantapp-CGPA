-- 0032: Pharmacology, a new department under a new faculty, Basic Medical Sciences.
-- Years 1 to 3 are the course table published by the Federal University of Health Sciences, Ila-Orangun
-- (B.Sc. Pharmacology, CCMAS, read 2026-12-30). That page lists no year 4, so year 4 is the national list in
-- the NUC Benchmark Minimum Academic Standards for Basic Medical and Health Sciences, section 3.8 Pharmacology.
-- Safe to apply twice.

insert into cgpa.faculties (name, slug) values ('Basic Medical Sciences', 'basic-medical-sciences')
on conflict (slug) do nothing;

insert into cgpa.departments (faculty_id, name, slug)
select f.id, 'Pharmacology', 'pharmacology' from cgpa.faculties f where f.slug = 'basic-medical-sciences'
on conflict (faculty_id, slug) do nothing;

insert into cgpa.courses (department_id, year, name, code, kind, slug, approval_status)
select d.id, v.year, v.name, v.code, v.kind,
       lower(regexp_replace(v.code, '[^a-zA-Z0-9]+', '-', 'g')), 'approved'
from (values
  (1, 'General Biology I', 'BIO101', 'core'),
  (1, 'General Biology Practical I', 'BIO107', 'core'),
  (1, 'Life-Saving Techniques', 'BMS101', 'core'),
  (1, 'General Chemistry I', 'CHM101', 'core'),
  (1, 'General Chemistry Practical I', 'CHM107', 'core'),
  (1, 'Introduction to Computer Science', 'COS101', 'core'),
  (1, 'Fundamentals of Information Literacy and Library Use', 'GST113', 'core'),
  (1, 'Elementary Mathematics I', 'MTH101', 'core'),
  (1, 'General Physics I', 'PHY101', 'core'),
  (1, 'General Physics Practical I', 'PHY107', 'core'),
  (1, 'General Biology II', 'BIO102', 'core'),
  (1, 'General Biology Practical II', 'BIO108', 'core'),
  (1, 'General Chemistry II', 'CHM102', 'core'),
  (1, 'General Chemistry Practical II', 'CHM108', 'core'),
  (1, 'Elementary Mathematics II', 'MTH102', 'core'),
  (1, 'Pharmaceutical Inorganic Chemistry', 'PHA102', 'core'),
  (1, 'General Physics II', 'PHY102', 'core'),
  (1, 'General Physics Practical II', 'PHY108', 'core'),
  (2, 'Anatomy of Upper and Lower Limbs', 'ANA201', 'core'),
  (2, 'General Biochemistry I', 'BCH201', 'core'),
  (2, 'General Biochemistry Practical I', 'BCH203', 'core'),
  (2, 'Genetics I', 'BIO201', 'core'),
  (2, 'Pharmaceutical Organic Chemistry', 'PCH203', 'core'),
  (2, 'Introductory Pharmacology', 'PHA203', 'core'),
  (2, 'Introductory Physiology and Blood', 'PIO201', 'core'),
  (2, 'Neurophysiology I', 'PIO305', 'core'),
  (2, 'Introduction to Pharmaceutical Microbiology', 'PMB201', 'core'),
  (2, 'Neuroanatomy', 'ANA210', 'core'),
  (2, 'Biostatistics', 'BIO208', 'core'),
  (2, 'Introductory Pharmacology Practical', 'PHA202', 'core'),
  (2, 'Student''s Work Experience Programme (SWEP)', 'PHA212', 'core'),
  (2, 'Endocrinology and Reproductive Physiology', 'PIO210', 'core'),
  (2, 'Renal and Body Fluids Physiology', 'PIO212', 'core'),
  (2, 'Introduction to Cardiovascular and Respiratory Physiology', 'PIO214', 'core'),
  (2, 'Gastrointestinal Physiology', 'PIO216', 'core'),
  (2, 'Introduction to Laboratory Physiology', 'PIO218', 'core'),
  (3, 'General Principles of Pharmacology', 'PHA301', 'core'),
  (3, 'Autonomic Pharmacology', 'PHA303', 'core'),
  (3, 'Neuropharmacology (CNS Depressants and Stimulants)', 'PHA305', 'core'),
  (3, 'Drug Discovery and Development', 'PHA307', 'core'),
  (3, 'Toxicology', 'PHA309', 'core'),
  (3, 'Research Methods, ICT Skills and Ethics in Pharmacology', 'PHA311', 'core'),
  (3, 'Renal and GIT Pharmacology', 'PHA313', 'core'),
  (3, 'Experimental Pharmacology I', 'PHA315', 'core'),
  (3, 'Systemic and Cellular Pathology', 'PHA317', 'core'),
  (3, 'Pharmacokinetics and Pharmacogenetics', 'PHA302', 'core'),
  (3, 'Cardiovascular and Respiratory Pharmacology', 'PHA306', 'core'),
  (3, 'Endocrine and Reproductive Pharmacology', 'PHA308', 'core'),
  (3, 'Antiseptics and Disinfectants', 'PHA310', 'core'),
  (3, 'Students'' Industrial Work Experience', 'PHA312', 'core'),
  (3, 'Introduction to Pharmacognosy and Phytochemistry', 'PHA314', 'core'),
  (4, 'Chemotherapy of Microbial Diseases, Vaccines and Sera', 'PHA401', 'core'),
  (4, 'Chemotherapy of Neoplastic Diseases', 'PHA402', 'core'),
  (4, 'Immunopharmacology: Inflammation, Allergy and Anaphylaxis', 'PHA403', 'core'),
  (4, 'Experimental Pharmacology II', 'PHA404', 'core'),
  (4, 'Psychopharmacology', 'PHA405', 'core'),
  (4, 'Seminars in Pharmacology', 'PHA407', 'core'),
  (4, 'Breeding and Care of Laboratory Animals and Laboratory Management', 'PHA409', 'core'),
  (4, 'Ethnopharmacology', 'PHA406', 'core'),
  (4, 'Projects in Pharmacology', 'PHA408', 'core'),
  (4, 'Quantitative Pharmacology', 'PHA412', 'core')
) as v(year, name, code, kind)
join cgpa.faculties f on f.slug = 'basic-medical-sciences'
join cgpa.departments d on d.faculty_id = f.id and d.slug = 'pharmacology'
on conflict (department_id, slug) do nothing;

do $$
declare n integer;
begin
  select count(*) into n from cgpa.courses c
    join cgpa.departments d on d.id = c.department_id
    join cgpa.faculties f on f.id = d.faculty_id
   where f.slug = 'basic-medical-sciences' and d.slug = 'pharmacology';
  if n <> 61 then
    raise exception 'Pharmacology should hold % courses, found %', 61, n;
  end if;
end $$;
