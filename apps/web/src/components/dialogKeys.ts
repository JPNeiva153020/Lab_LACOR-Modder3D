/**
 * O botão usado pode sumir da janela depois do clique ("Criar link" vira o link), e o teclado
 * fica solto na página. Devolve o foco à janela aberta, para Esc e Tab continuarem nela.
 */
export function keepKeysInDialog(): void {
  document.addEventListener('keydown', (e) => {
    if (e.target !== document.body || (e.key !== 'Escape' && e.key !== 'Tab')) return;
    const dialog = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')].pop();
    if (!dialog) return;
    dialog.focus();
    if (e.key === 'Escape') dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
}
