import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const source = process.argv[2];
if (!source) throw new Error('Informe a pasta dos seis arquivos Markdown aprovados.');
const versions = { basico: 'basic-v1', intermediario: 'intermediate-v1', avancado: 'advanced-v1' };
const lessons = {};
for (const [name, version] of Object.entries(versions)) {
  lessons[version] = [];
  for (const range of ['01-04', '05-08']) {
    const file = `modulo-${name}-encontros-${range}.md`;
    const raw = fs.readFileSync(path.join(source, file), 'utf8');
    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    const matches = [...raw.matchAll(/^# Encontro (\d+) — (.+)$/gm)];
    if (matches.length !== 4) throw new Error(`Encontros inválidos em ${file}`);
    matches.forEach((match, i) => {
      const number = Number(match[1]);
      const body = raw.slice(match.index, matches[i+1]?.index ?? raw.length)
        .split(/^## Encerramento do Módulo/m)[0].trim();
      const section = (title) => {
        const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const found = body.match(new RegExp(`^## ${escaped}\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm'));
        if (!found) throw new Error(`Seção ${title} ausente em ${file} / ${number}`);
        return found[1].trim();
      };
      const homily = section('Homilia vinculada');
      lessons[version].push({ number, title: match[2], teacher: body, summary: section('Síntese para o participante'),
        homily, source: { file, sha256: hash } });
    });
  }
  if (lessons[version].map(x=>x.number).join(',') !== '1,2,3,4,5,6,7,8') throw new Error(`Sequência inválida: ${version}`);
}
const output = new URL('../private/', import.meta.url);
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
fs.writeFileSync(new URL('catechesis-v3.json', output), JSON.stringify(lessons, null, 2)+'\n', { mode: 0o600 });
