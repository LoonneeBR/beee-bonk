// HUD, avisos e telas sobrepostas.
const $ = (s) => document.querySelector(s);

const MELHORIAS = [
  ['bota', 'Botas de pastor', 'Você e o rebanho correm mais'],
  ['quique', 'Lã elástica', 'A ovelha quica em mais um saqueador'],
  ['cabeca', 'Cabeça dura', 'Bonks empurram mais longe'],
  ['mola', 'Perna de mola', 'Pulos mais altos'],
  ['porteira', 'Porteira larga', 'Entrega no curral mais rápida'],
  ['coracao', 'Ensopado', '+1 coração'],
];

export function criarUI() {
  let avisoFim;
  const ui = {
    pausado: false,
    atualizar(e, rebanho) {
      $('#hearts').textContent = '❤'.repeat(Math.max(e.vidas, 0)) || '💀';
      $('#flock').textContent = rebanho;
      $('#saved').textContent = `${e.salvos}/${e.meta}`;
      $('#bonks').textContent = e.bonks;
    },
    avisar(texto) {
      $('#toast').textContent = texto;
      clearTimeout(avisoFim);
      avisoFim = setTimeout(() => { $('#toast').textContent = ''; }, 1600);
    },
    oferecerMelhoria(aplicar) {
      ui.pausado = true;
      const opcoes = [...MELHORIAS].sort(() => Math.random() - 0.5).slice(0, 3);
      $('#cards').replaceChildren(...opcoes.map(([id, nome, desc]) => {
        const b = document.createElement('button');
        const d = document.createElement('small');
        b.type = 'button';
        d.textContent = desc;
        b.append(nome, d);
        b.onclick = () => {
          aplicar(id);
          $('#upgrade').hidden = true;
          ui.pausado = false;
          b.blur();
        };
        return b;
      }));
      $('#upgrade').hidden = false;
    },
    fim(e) {
      const min = Math.floor(e.tempo / 60), s = String(Math.floor(e.tempo % 60)).padStart(2, '0');
      $('#summary').textContent = `${e.salvos} ovelhas salvas · ${e.bonks} bonks · ${min}:${s} de resistência`;
      $('#over').hidden = false;
    },
  };
  return ui;
}
