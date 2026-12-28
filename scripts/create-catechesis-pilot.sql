-- Turma piloto em rascunho. Datas e horário são propostas a confirmar.
-- Executar uma única vez após verificar que o identificador não existe.
INSERT OR IGNORE INTO catechesis_cohorts (id,module_version_id,title,starts_on,ends_on,status)
VALUES ('catechesis-pilot-basic-2027','basic-v1','Piloto fechado — Básico 2027 (horário a confirmar)','2027-05-09','2027-08-15','draft');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-1','catechesis-pilot-basic-2027','basic-1',1,'2027-05-09T12:00:00.000Z','2027-05-09T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-2','catechesis-pilot-basic-2027','basic-2',2,'2027-05-23T12:00:00.000Z','2027-05-23T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-3','catechesis-pilot-basic-2027','basic-3',3,'2027-06-06T12:00:00.000Z','2027-06-06T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-4','catechesis-pilot-basic-2027','basic-4',4,'2027-06-20T12:00:00.000Z','2027-06-20T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-5','catechesis-pilot-basic-2027','basic-5',5,'2027-07-04T12:00:00.000Z','2027-07-04T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-6','catechesis-pilot-basic-2027','basic-6',6,'2027-07-18T12:00:00.000Z','2027-07-18T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-7','catechesis-pilot-basic-2027','basic-7',7,'2027-08-01T12:00:00.000Z','2027-08-01T13:30:00.000Z');
INSERT OR IGNORE INTO catechesis_meetings (id,cohort_id,topic_id,meeting_number,starts_at,ends_at) VALUES ('catechesis-pilot-basic-2027-8','catechesis-pilot-basic-2027','basic-8',8,'2027-08-15T12:00:00.000Z','2027-08-15T13:30:00.000Z');
INSERT INTO admin_audit_events (actor_subject,action,resource_type,resource_id,metadata)
SELECT 'project-maintenance','create','catechesis_cohort','catechesis-pilot-basic-2027','{"status":"draft","schedule":"provisional"}'
WHERE NOT EXISTS (SELECT 1 FROM admin_audit_events WHERE resource_id='catechesis-pilot-basic-2027' AND action='create');
