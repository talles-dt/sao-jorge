PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS octoechos_modules (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  level TEXT NOT NULL CHECK (level IN ('reader', 'cantor_functional', 'cantor_autonomous')),
  module_number INTEGER NOT NULL UNIQUE CHECK (module_number BETWEEN 1 AND 12),
  title TEXT NOT NULL,
  objective TEXT NOT NULL,
  mastery_criterion TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS octoechos_enrollments (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  current_level TEXT NOT NULL DEFAULT 'reader' CHECK (current_level IN ('reader', 'cantor_functional', 'cantor_autonomous')),
  base_ni_hz REAL NOT NULL DEFAULT 261.63,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS octoechos_magic_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS octoechos_sessions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS octoechos_module_progress (
  id TEXT PRIMARY KEY,
  enrollment_id TEXT NOT NULL REFERENCES octoechos_enrollments(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES octoechos_modules(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  completed_drills_json TEXT NOT NULL DEFAULT '[]',
  completed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(enrollment_id, module_id)
);

CREATE TABLE IF NOT EXISTS octoechos_srs_cards (
  id TEXT PRIMARY KEY,
  enrollment_id TEXT NOT NULL REFERENCES octoechos_enrollments(id) ON DELETE CASCADE,
  card_key TEXT NOT NULL,
  queue TEXT NOT NULL CHECK (queue IN ('neume', 'ear_tone', 'cadence')),
  ease_factor REAL NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL,
  last_reviewed_at TEXT,
  UNIQUE(enrollment_id, card_key)
);

CREATE TABLE IF NOT EXISTS octoechos_submissions (
  id TEXT PRIMARY KEY,
  enrollment_id TEXT NOT NULL REFERENCES octoechos_enrollments(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('reader', 'cantor_functional', 'cantor_autonomous')),
  milestone_key TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  duration_seconds INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'needs_revision')),
  reviewer_notes TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_octoechos_progress_enrollment ON octoechos_module_progress(enrollment_id, status);
CREATE INDEX IF NOT EXISTS idx_octoechos_srs_due ON octoechos_srs_cards(enrollment_id, due_at);
CREATE INDEX IF NOT EXISTS idx_octoechos_submissions_status ON octoechos_submissions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_octoechos_magic_tokens_expiry ON octoechos_magic_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_octoechos_sessions_expiry ON octoechos_sessions(expires_at);

INSERT OR IGNORE INTO octoechos_modules (id, slug, level, module_number, title, objective, mastery_criterion) VALUES
('oct-01','fundamentos-vocais','reader',1,'Fundamentos Vocais e Percepção Auditiva','Construir respiração, apoio e sustentação de afinação básica.','Sustentar nota fixa por 10-12s e repetir padrões de até 3 notas.'),
('oct-02','recitativo-liturgico','reader',2,'Dicção, Prosódia e Recitativo Litúrgico','Proclamar Salmos, Hexapsalmos e Epístola com tom estável.','Ler um salmo e uma Epístola com variação inferior a meio tom.'),
('oct-03','isokratima-respostas','reader',3,'Isokratima Básico e Respostas Fixas','Sustentar ison fixo e cantar respostas fixas da Liturgia e Vésperas.','Sustentar ison estável em uma peça inteira e executar respostas fixas de memória.'),
('oct-04','horologion-escuta','reader',4,'Estrutura dos Ofícios e Escuta do Octoechos','Dominar o Horologion e distinguir as 3 famílias sonoras de ouvido.','Localizar partes fixas no Horologion e classificar trechos diatônicos, cromáticos e enarmônicos.'),
('oct-05','notacao-escala-diatonica','cantor_functional',5,'Notação Bizantina e Escala Diatônica','Ler neumas primários em parallagi na escala de 72 moria.','Solfejar à primeira vista frases diatônicas de 8-16 neumas sobre ison.'),
('oct-06','tons-diatonicos-1','cantor_functional',6,'Tons Diatônicos I: 4º Plagal e 1º Tom','Internalizar Neagie (Ni) e Ananes (Pa) com pacote âncora de 4 peças.','Cantar de memória apichima e Apolytikion e ler o restante do pacote.'),
('oct-07','tons-diatonicos-2','cantor_functional',7,'Tons Diatônicos II: 1º Plagal e 4º Tom','Dominar saltos compostos, aphona básicos e as bases do 4º Tom (Legetos/Agia).','Ler saltos combinados sem pausa e diferenciar Vou, Pa e Di no 4º Tom.'),
('oct-08','tons-cromaticos','cantor_functional',8,'Tons Cromáticos: 2º Plagal e 2º Tom','Dominar cromático duro, cromático brando e leitura de fthorai.','Entrar em ambos os tons apenas pelo ison e fthora escrita.'),
('oct-09','tons-enarmonicos-isokratima','cantor_functional',9,'Tons Enarmônicos e Isokratima Modal','Fechar o 3º Tom e o Varis e dominar trocas dinâmicas de ison.','Identificar os 8 tons em até 10s e executar isokratima modal.'),
('oct-10','atracoes-generos','cantor_autonomous',10,'Atrações Avançadas, Modulações e Três Gêneros','Aplicar diesis/yfesis, modulações internas e introduzir gênero papádico.','Ler peças com modulação sem perder a tônica e cantar 2 Querúbicos.'),
('oct-11','prosodia-automela','cantor_autonomous',11,'Prosódia em Português, Automela e Prosomia','Adaptar fórmulas melódicas a textos novos em português.','Cantar prosomion inédito em português diretamente do texto marcado.'),
('oct-12','typikon-estante','cantor_autonomous',12,'Typikon Prático e Condução de Estante','Cruzar Octoechos, Menaion, Triodion, Pentecostarion e Horologion.','Montar e conduzir Vésperas, Matinas e Liturgia de domingo com festa.');
