// Preferências e recordes no próprio navegador. Falha em silêncio se o armazenamento estiver bloqueado.
const CHAVE = 'beee-bonk';
const PADRAO = { musica: 60, efeitos: 80, nome: 'Pastor', dificuldade: 'normal', interface: 'medio', rank: [] };

export function carregar() {
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE)) };
  } catch {
    return { ...PADRAO };
  }
}

export function salvar(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch { /* sem armazenamento: vale só nesta sessão */ }
}
