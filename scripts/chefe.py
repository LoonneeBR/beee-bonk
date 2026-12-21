"""Gera o retrato do chefe (lanceiro) de cada cor a partir do 1º quadro da folha parada."""
from PIL import Image
for c in 'yrk':
    folha = Image.open(f'public/sprites/lanceiro_idle_{c}.png').convert('RGBA')
    h = folha.height
    quadro = folha.crop((0, 0, h, h))
    # recorte fixo no corpo (a lança ocuparia a caixa inteira): cabeça e ombros
    retrato = quadro.crop((120, 95, 200, 175))
    caixa = retrato.getbbox()
    if caixa:
        retrato = retrato.crop(caixa)
    lado = max(retrato.size)
    tela = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    tela.paste(retrato, ((lado - retrato.width) // 2, (lado - retrato.height) // 2))
    tela.resize((96, 96), Image.NEAREST).save(f'public/ui/chefe_{c}.png')
