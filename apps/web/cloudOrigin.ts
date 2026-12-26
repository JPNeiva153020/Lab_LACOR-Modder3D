/** Para o build se a nuvem estiver mal configurada; a chave secreta nunca pode ir para o site. */
export function cloudOriginOf(env: Record<string, string>): string {
  const { VITE_CLOUD_URL: url, VITE_CLOUD_KEY: key } = env;
  if (!url && !key) return '';
  if (!url || !key) throw new Error('Defina VITE_CLOUD_URL e VITE_CLOUD_KEY juntas, ou nenhuma.');
  const role = key.startsWith('eyJ')
    ? (JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()) as { role?: string }).role
    : key.startsWith('sb_publishable_') && 'anon';
  if (role !== 'anon') {
    throw new Error('VITE_CLOUD_KEY precisa ser a chave pública (sb_publishable_…). A secreta daria acesso a tudo.');
  }
  const { protocol, hostname, origin } = new URL(url);
  if (protocol !== 'https:' && hostname !== '127.0.0.1') throw new Error('VITE_CLOUD_URL precisa ser https.');
  return origin;
}
