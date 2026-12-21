"""Monta as imagens de interface em public/ui a partir das folhas fatiadas do Tiny Swords.

As folhas trazem os pedaços (cantos, bordas, miolo) separados por espaços transparentes.
Aqui os pedaços são encostados para virarem imagens usáveis em CSS border-image.
"""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
PACK = RAIZ / '_assets/Tiny Swords (Free Pack)/Tiny Swords (Free Pack)'
UI = PACK / 'UI Elements/UI Elements'
SAIDA = RAIZ / 'public/ui'


def abrir(caminho):
    return Image.open(caminho).convert('RGBA')


def faixas(ocupado):
    """Intervalos contínuos de posições com pixels."""
    res, ini = [], None
    for i, v in enumerate(list(ocupado) + [False]):
        if v and ini is None:
            ini = i
        elif not v and ini is not None:
            res.append((ini, i))
            ini = None
    return res


def juntar(img):
    alfa = img.getchannel('A')
    cols = faixas(alfa.crop((x, 0, x + 1, img.height)).getbbox() for x in range(img.width))
    lins = faixas(alfa.crop((0, y, img.width, y + 1)).getbbox() for y in range(img.height))
    out = Image.new('RGBA', (sum(b - a for a, b in cols), sum(b - a for a, b in lins)))
    y = 0
    for y0, y1 in lins:
        x = 0
        for x0, x1 in cols:
            out.paste(img.crop((x0, y0, x1, y1)), (x, y))
            x += x1 - x0
        y += y1 - y0
    return out


def salvar(img, nome):
    img.save(SAIDA / f'{nome}.png')
    print(f'{nome}: {img.width}x{img.height}')


SAIDA.mkdir(parents=True, exist_ok=True)
for origem, nome in [
    ('Papers/RegularPaper.png', 'paper'),
    ('Wood Table/WoodTable.png', 'wood'),
    ('Buttons/BigRedButton_Regular.png', 'btn_red'),
    ('Buttons/BigRedButton_Pressed.png', 'btn_red_down'),
    ('Buttons/BigBlueButton_Regular.png', 'btn_blue'),
    ('Buttons/BigBlueButton_Pressed.png', 'btn_blue_down'),
    ('Bars/BigBar_Base.png', 'bar'),
]:
    salvar(juntar(abrir(UI / origem)), nome)

# fitas: cada linha de 128px da folha é uma cor
fitas = abrir(UI / 'Ribbons/BigRibbons.png')
for i, cor in enumerate(['blue', 'red', 'yellow']):
    salvar(juntar(fitas.crop((0, i * 128, fitas.width, (i + 1) * 128))), f'ribbon_{cor}')

# peças soltas: só recorta a margem vazia
for origem, nome in [
    ('Bars/BigBar_Fill.png', 'bar_fill'),
    ('Human Avatars/Avatars_05.png', 'avatar'),
    ('Buttons/SmallRedRoundButton_Regular.png', 'round_red'),
    ('Buttons/SmallBlueRoundButton_Regular.png', 'round_blue'),
    ('Buttons/SmallBlueSquareButton_Regular.png', 'square_blue'),
    ('Icons/Icon_01.png', 'i_hammer'),
    ('Icons/Icon_03.png', 'i_coin'),
    ('Icons/Icon_04.png', 'i_meat'),
    ('Icons/Icon_05.png', 'i_sword'),
    ('Icons/Icon_06.png', 'i_shield'),
    ('Icons/Icon_07.png', 'i_up'),
    ('Icons/Icon_07.png', 'i_play'),
    ('Icons/Icon_08.png', 'i_arrow'),
    ('Icons/Icon_11.png', 'i_about'),
    ('Icons/Icon_10.png', 'i_gear'),
    ('Icons/Icon_12.png', 'i_note'),
]:
    img = abrir(UI / origem)
    salvar(img.crop(img.getbbox()), nome)

ovelha = abrir(PACK / 'Terrain/Resources/Meat/Sheep/Sheep_Idle.png').crop((0, 0, 128, 128))
salvar(ovelha.crop(ovelha.getbbox()), 'i_sheep')

casa = abrir(RAIZ / 'public/sprites/house.png')
salvar(casa.crop(casa.getbbox()), 'i_house')
