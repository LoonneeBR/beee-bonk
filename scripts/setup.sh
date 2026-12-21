#!/usr/bin/env bash
# Copia só os sprites usados para public/sprites e gera as imagens da interface.
set -e
cd "$(dirname "$0")/.."
S="_assets/Tiny Swords (Free Pack)/Tiny Swords (Free Pack)"
D=public/sprites
mkdir -p "$D"

# Pastor, ovelha, cenário e efeitos
cp "$S/Units/Blue Units/Pawn/Pawn_Idle.png" $D/pawn_idle.png
cp "$S/Units/Blue Units/Pawn/Pawn_Run.png" $D/pawn_run.png
cp "$S/Units/Blue Units/Pawn/Pawn_Interact Hammer.png" $D/pawn_hit.png
cp "$S/Terrain/Resources/Meat/Sheep/Sheep_Idle.png" $D/sheep_idle.png
cp "$S/Terrain/Resources/Meat/Sheep/Sheep_Move.png" $D/sheep_move.png
cp "$S/Terrain/Tileset/Tilemap_color1.png" $D/tiles.png
cp "$S/Terrain/Resources/Wood/Trees/Tree1.png" $D/tree.png
cp "$S/Terrain/Decorations/Bushes/Bushe1.png" $D/bush.png
cp "$S/Terrain/Decorations/Rocks/Rock1.png" $D/rock.png
cp "$S/Particle FX/Dust_01.png" $D/dust.png
cp "$S/Particle FX/Water Splash.png" $D/splash.png
cp "$S/Particle FX/Explosion_01.png" $D/explosao.png
cp "$S/UI Elements/UI Elements/Icons/Icon_03.png" $D/coin.png
cp "$S/Units/Red Units/Archer/Arrow.png" $D/arrow.png

# Construções e aliados
cp "$S/Buildings/Blue Buildings/House1.png" $D/house.png
cp "$S/Buildings/Blue Buildings/Tower.png" $D/tower.png
cp "$S/Buildings/Blue Buildings/Barracks.png" $D/barracks.png
cp "$S/Buildings/Blue Buildings/Monastery.png" $D/monastery.png
cp "$S/Units/Blue Units/Monk/Idle.png" $D/monk_idle.png
cp "$S/Units/Blue Units/Archer/Archer_Idle.png" $D/aliado_idle.png
cp "$S/Units/Blue Units/Archer/Archer_Shoot.png" $D/aliado_shoot.png

# Inimigos por território: y = amarelo, r = vermelho, k = preto
for par in "Yellow Units:y" "Red Units:r" "Black Units:k"; do
  dir="${par%%:*}"; c="${par##*:}"
  cp "$S/Units/$dir/Warrior/Warrior_Idle.png" $D/raider_idle_$c.png
  cp "$S/Units/$dir/Warrior/Warrior_Run.png" $D/raider_run_$c.png
  cp "$S/Units/$dir/Warrior/Warrior_Attack1.png" $D/raider_attack_$c.png
  cp "$S/Units/$dir/Warrior/Warrior_Attack2.png" $D/raider_attack2_$c.png
  L="$S/Units/$dir/Lancer"
  cp "$L/Lancer_Idle.png" $D/lanceiro_idle_$c.png
  cp "$L/Lancer_Run.png" $D/lanceiro_run_$c.png
  cp "$L/Lancer_Right_Attack.png" $D/lanceiro_attack_$c.png
  cp "$S/Units/$dir/Archer/Archer_Idle.png" $D/archer_idle_$c.png
  cp "$S/Units/$dir/Archer/Archer_Run.png" $D/archer_run_$c.png
  cp "$S/Units/$dir/Archer/Archer_Shoot.png" $D/archer_shoot_$c.png
done

python scripts/chefe.py   # retratos do chefe
python scripts/ui.py   # interface (precisa do Pillow)
