import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';
import { conceal, digest, findMarks, fingerprint, hex, hide, isHome, reveal } from '../apps/web/src/seal/cipher.js';
import { HOMES } from '../apps/web/vite.config.js';

describe('selo contra cópia', () => {
  it('o resumo é o SHA-256 de verdade, em todos os tamanhos', () => {
    for (let n = 0; n < 200; n++) {
      const bytes = randomBytes(n);
      expect(hex(digest(bytes))).toBe(createHash('sha256').update(bytes).digest('hex'));
    }
  });

  it('abre só nos endereços do laboratório e nas prévias dele', () => {
    const homes = HOMES.map((h) => fingerprint(`sal|${h}`));
    for (const ok of ['lab-lacor.pages.dev', 'LAB-LACOR.pages.dev', 'a1b2c3.lab-lacor.pages.dev', 'lab-lacor.pages.dev.', 'localhost', '127.0.0.1', '[::1]']) expect(isHome(ok, 'sal', homes), ok).toBe(true);
    for (const bad of ['', 'pages.dev', 'lab-lacor2.pages.dev', 'xlab-lacor.pages.dev', 'lab-lacor.pages.dev.golpe.com', 'localhost.golpe.com', '10.0.0.1', '27.0.0.1']) expect(isHome(bad, 'sal', homes), bad).toBe(false);
  });

  it('o aviso vai cifrado, e a marca invisível volta inteira', () => {
    const text = 'Cópia não autorizada\n'.repeat(9);
    expect(atob(conceal(text, 'k'))).not.toContain('autorizada');
    expect(reveal(conceal(text, 'k'), 'k')).toBe(text);
    const page = `© 2026${hide('LACOR 2026-12-27 abc')} João`;
    expect(page.replace(/[\u200b\u200c\u2060]/g, '')).toBe('© 2026 João');
    expect(findMarks(`x${page}y`)).toEqual(['LACOR 2026-12-27 abc']);
    expect(findMarks(JSON.stringify(page).replace(/[\u200b\u200c\u2060]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`))).toEqual(['LACOR 2026-12-27 abc']);
    expect(findMarks('nada')).toEqual([]);
  });
});

describe('aviso de cópia no banco', () => {
  let db: any;
  const [chefe, ana] = [randomUUID(), randomUUID()];
  const rpc = (who: string | null, name: string, args = {}) => callRpc(db, who ? 'authenticated' : 'anon', who, name, args);
  const report = (p_host: string | null) => rpc(null, 'report_copy', { p_host });
  beforeAll(async () => {
    db = await createDatabase();
    for (const id of [chefe, ana]) {
      await db.query('insert into private.invites (email) values ($1)', [`${id}@x.test`]);
      await db.query('insert into auth.users values ($1, $2)', [id, `${id}@x.test`]);
      await rpc(id, 'accept_terms', { p_terms_version: '5', p_adult: true, p_name: 'Fulana' });
    }
    await db.query('insert into private.site_admins (email) values ($1)', [`${chefe}@x.test`]);
  }, 30_000);
  afterAll(() => db.close());

  it('guarda só endereço de site, sem repetir, e só a administração vê', async () => {
    await report('Copia.exemplo.com');
    await report('copia.exemplo.com');
    for (const bad of [null, '', 'localhost', '10.0.0.1', 'a b.com', '<script>.com', `${'a'.repeat(300)}.com`]) await report(bad);
    expect(await rpc(chefe, 'admin_copies')).toMatchObject([{ host: 'copia.exemplo.com', times: 1 }]);
    await db.query("update private.site_copies set last_at = last_at - interval '2 minutes'");
    await report('copia.exemplo.com');
    expect((await rpc(chefe, 'admin_copies'))[0].times).toBe(2);
    await expect(rpc(ana, 'admin_copies')).rejects.toThrow('not_admin');
    await expect(rpc(null, 'admin_copies')).rejects.toThrow('permission denied');
  });

  it('a lista não passa de 200 endereços', async () => {
    await db.query("insert into private.site_copies (host, last_at) select 's' || n || '.com', now() - interval '1 day' from generate_series(1, 250) n");
    await report('nova.com');
    const list = await rpc(chefe, 'admin_copies');
    expect(list).toHaveLength(200);
    expect(list[0].host).toBe('nova.com');
  });
});
