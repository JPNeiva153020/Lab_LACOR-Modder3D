const VISITOR_KEY = 'lacor_usage_visitor';

/** Número sorteado que troca todo dia: não dá para seguir alguém sem conta de um dia para o outro. */
export function visitorOf(day: string): string {
  try {
    const [savedDay, saved] = (localStorage.getItem(VISITOR_KEY) ?? '').split(' ');
    if (savedDay === day && saved) return saved;
  } catch {
    // Sem armazenamento, sorteia de novo
  }
  const id = crypto.randomUUID();
  try {
    localStorage.setItem(VISITOR_KEY, `${day} ${id}`);
  } catch {
    // Sem armazenamento, vale só agora
  }
  return id;
}

export function device(): 'computador' | 'tablet' | 'celular' {
  if (!matchMedia('(pointer: coarse)').matches) return 'computador';
  return Math.min(screen.width, screen.height) < 600 ? 'celular' : 'tablet';
}
