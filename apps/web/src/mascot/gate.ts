const KEY = 'lacor_opening';

/** "Ver a abertura de novo", em Aparência: recarrega e mostra a entrada a quem já está dentro. */
export function replayOpening(): void {
  try {
    sessionStorage.setItem(KEY, 'again');
  } catch {
    return;
  }
  location.reload();
}

/** Vale uma vez: recarregar depois disso já entra direto. */
export function openingAsked(): boolean {
  try {
    return sessionStorage.getItem(KEY) === 'again';
  } catch {
    return false;
  }
}
export function openingSeen(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento, openingAsked já respondeu que não
  }
}
