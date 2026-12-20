#!/usr/bin/env bash
# Copia só os sprites usados para public/sprites e instala as dependências.
set -e
cd "$(dirname "$0")/.."
S="_assets/Tiny Swords (Free Pack)/Tiny Swords (Free Pack)"
D=public/sprites
mkdir -p "$D"
cp "$S/Units/Blue Units/Pawn/Pawn_Idle.png" $D/pawn_idle.png
cp "$S/Units/Blue Units/Pawn/Pawn_Run.png" $D/pawn_run.png
cp "$S/Units/Red Units/Warrior/Warrior_Idle.png" $D/raider_idle.png
cp "$S/Units/Red Units/Warrior/Warrior_Run.png" $D/raider_run.png
cp "$S/Terrain/Resources/Meat/Sheep/Sheep_Idle.png" $D/sheep_idle.png
cp "$S/Terrain/Resources/Meat/Sheep/Sheep_Move.png" $D/sheep_move.png
cp "$S/Terrain/Tileset/Tilemap_color1.png" $D/tiles.png
cp "$S/Terrain/Resources/Wood/Trees/Tree1.png" $D/tree.png
cp "$S/Terrain/Decorations/Bushes/Bushe1.png" $D/bush.png
cp "$S/Terrain/Decorations/Rocks/Rock1.png" $D/rock.png
cp "$S/Particle FX/Dust_01.png" $D/dust.png
cp "$S/Particle FX/Water Splash.png" $D/splash.png
cp "$S/Buildings/Blue Buildings/House1.png" $D/house.png
