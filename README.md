# 像素小屋 · Pixel Homestead

A single-file, zero-dependency pixel-art life simulation, home building, decorating, crafting, and survival game.

**Made by CAE**

- **Live Play (Vercel)**: https://pixel-life-sim-olive.vercel.app

## Features

- **Main Menu & Character Customizer**: Start from the pixel-art title menu, customize your protagonist (skin tone, 8 hairstyles, 8 hair colors, 6 outfit styles, hats, glasses/accessories, shoes, personality trait), toggle solo or companion start, and pick any of the 6 starting maps.
- **6 Playable `36×24` Areas**:
  - `🏡 暖阳小屋` (Furnished Starter Cottage)
  - `🌱 晨风空地` (Open Buildable Meadow Plot)
  - `🌊 湖畔空地` (Lakeside Beach & Pier Buildable Plot)
  - `🌸 樱花广场` (Community Fountain, Café & Arcade Plaza)
  - `🌲 迷雾密林` (Hunting & Foraging Pine Forest)
  - `🏜️ 落日峡谷` (Red-Rock Mining & Oasis Frontier)
- **Building, Decorating & Autonomous Self-Building**: 12 floor types, 8 wall/door/window types, 49 furniture & decor items, free cabin/villa templates, or click `🏗️ 自主盖房` to watch residents walk and construct a house tile-by-tile themselves.
- **Strict Hunting & Foraging Food Survival**: Residents have 6 needs including hunger and thirst — and can die of starvation or dehydration. Food comes strictly from hunting wildlife (`rabbit`, `deer`, `boar`) and foraging finite berry bushes, mushroom patches, and desert cacti.
- **Gathering, Crafting & Gun Combat**: Chop trees for wood, mine boulders for stone and ore, and craft melee weapons, shields/armor, potions, auto-firing guard turrets, and 3 ranged guns (`像素手枪`, `双管霰弹枪`, `星能脉冲枪`).
- **10-Day Raider Waves & 3-Minute Tax Evasion Police**: Defend against pixel raiders every 10 days, or deal with siren-flashing Tax Police arriving every 3 minutes (pay taxes, bluff with skills, or evade and fight back).

## Play Locally

Open `index.html` or `pixel-life-sim.html` directly in any modern browser — no server or external assets required.

## Rebuild Single HTML

```bash
node src/build.mjs
```
