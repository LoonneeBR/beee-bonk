// Entrada unificada: teclado, mouse e toque viram { x, z, pular, lancar, dash }.
const teclas = new Set();
const toque = { x: 0, z: 0 };
let pediuPulo = false, pediuLance = false, pediuDash = false, pediuImpacto = false, pediuUsar = false;
let clique = null; // onde o jogador clicou/tocou na cena: main.js descobre se há um inimigo ali

export function iniciarEntrada(canvas) {
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return; // digitando o nome ou ajustando volume
    // atalhos do navegador atrapalham a partida (Ctrl+S salvar, Ctrl+P imprimir...). Ctrl+W/T/N a página não bloqueia sozinha:
    // main.js pede confirmação ao sair no meio da partida e, em tela cheia, trava o teclado (Chrome/Edge).
    if (['F1', 'F3', 'F7'].includes(e.code)) e.preventDefault();
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !['KeyR', 'Equal', 'Minus', 'Digit0'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    teclas.add(e.code);
    if (e.code === 'Space') pediuPulo = true;
    if (e.code === 'KeyE') pediuUsar = true;
    if (e.code === 'KeyJ' || e.code === 'KeyK') pediuLance = true;
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') pediuImpacto = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') pediuDash = true;
  });
  // botão do meio (rolagem automática), menu de contexto, arrastar e selecionar texto não servem no jogo
  addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('auxclick', (e) => e.preventDefault());
  addEventListener('mousedown', (e) => { if (e.button !== 0 && e.target.tagName !== 'INPUT') e.preventDefault(); });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());
  // mouse: sempre arremessa (no inimigo clicado ou no mais próximo); toque na cena: só arremessa se tocar num inimigo
  canvas.addEventListener('pointerdown', (e) => {
    clique = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'mouse') pediuLance = true;
  });

  if (!matchMedia('(pointer: coarse)').matches) return;
  const area = document.querySelector('#touch');
  const base = document.querySelector('#stick'), pino = base.querySelector('i');
  area.dataset.ativo = '1';
  const mover = (e) => {
    const r = base.getBoundingClientRect();
    let x = (e.clientX - r.x - r.width / 2) / 45, z = (e.clientY - r.y - r.height / 2) / 45;
    const m = Math.hypot(x, z);
    if (m > 1) { x /= m; z /= m; }
    toque.x = x;
    toque.z = z;
    pino.style.translate = `${x * 35}px ${z * 35}px`;
  };
  const soltar = () => { toque.x = toque.z = 0; pino.style.translate = ''; };
  base.addEventListener('pointerdown', (e) => { base.setPointerCapture(e.pointerId); mover(e); });
  base.addEventListener('pointermove', (e) => { if (base.hasPointerCapture(e.pointerId)) mover(e); });
  base.addEventListener('pointerup', soltar);
  base.addEventListener('pointercancel', soltar);
  document.querySelector('#btnJump').addEventListener('pointerdown', () => { pediuPulo = true; });
  document.querySelector('#btnDash').addEventListener('pointerdown', () => { pediuDash = true; });
  document.querySelector('#btnSlam').addEventListener('pointerdown', () => { pediuImpacto = true; });
  document.querySelector('#btnUsar').addEventListener('pointerdown', () => { pediuUsar = true; });
  document.querySelector('#btnThrow').addEventListener('pointerdown', () => { pediuLance = true; });
}

export function lerEntrada() {
  const t = (a, b) => (teclas.has(a) || teclas.has(b) ? 1 : 0);
  let x = t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft') + toque.x;
  let z = t('KeyS', 'ArrowDown') - t('KeyW', 'ArrowUp') + toque.z;
  const m = Math.hypot(x, z);
  if (m > 1) { x /= m; z /= m; }
  const r = { x, z, pular: pediuPulo, lancar: pediuLance, dash: pediuDash, impacto: pediuImpacto, interagir: pediuUsar, clique };
  clique = null;
  pediuPulo = pediuLance = pediuDash = pediuImpacto = pediuUsar = false;
  return r;
}
