# Século Errado na Lua
Jogo de exploração em 3D numa Lua em tamanho real (raio de 1.737,4 km, 1 unidade = 1 metro). Vinte e quatro objetos de outros séculos caíram na Lua: procure com o pulso, sintonize no relógio, escolha o século certo e veja o portal levar cada um de volta. Os 7 pousos reais têm missão própria e uma corrida de jipe. Perto do polo sul fica Luápolis, uma cidade completa, com moradores e cinco missões próprias. Abra `index.html` por um servidor local.

- `esfera.js`, `terreno.js`, `png.js`: a esfera e o relevo. São quatro camadas de altura medida, da Lua inteira (5,3 km por ponto) ao vale da Apollo 17 (5 m por ponto). O detalhe menor que cada camada é gerado por fórmula e nunca se repete.
- `obra.js` (worker) e `chao.js`: malhas em 19 níveis de detalhe (o último só quando o aparelho aguenta), sombras do Sol.
- `visual.js`: luz, solo, céu e materiais. `formas.js`, `pecas.js`: nave, jipe, rochas, rampas e peças das missões. `seculos.js`: os objetos fora do tempo. `astronauta.js`: o personagem. `falas.js`: o que ele diz.
- `portal.js`: o portal e as paisagens de cada século. `missoes.js`: as sete missões. `corrida.js`: pistas, portas, rampas e medalhas.
- `casas.js`: a planta de Luápolis (domo, lojas, moradas, estufas, porto, mina, usina, trilho e paredes que barram). `gente.js`: os moradores, desenhados de uma vez só. `cidade.js`: rotinas, conversas, missões, trem, luneta, museu e o cachorro Parafuso.
- `jogo.js`: controles, física, câmera, pulso, relógio, estrelas, álbum, órbita e níveis de gráfico. `som.js`: sons, música e voz, tudo feito na hora.
- `mapa/`: `relevo.png` (Lua inteira), `r/` (1,3 km por ponto, em quadros), `s/` (cada pouso, 118 m por ponto; `a17v` é o vale da Apollo 17, `polo` é a região da cidade), `tom.jpg` (cor dos minerais), `solo.jpg` (textura do chão, gerada).
- `node teste.mjs` confere o relevo.

## Créditos
- Personagem: proporções, olhos e bocas do motor "Histórias em código", Copyright 2026 LABS, https://github.com/paullabs. Uso e modificação livres com crédito; não pode ser vendido como produto.
- Altura: LOLA, Lunar Reconnaissance Orbiter (NASA/GSFC), pelo USGS Astrogeology.
- Fotos: mosaico LROC WAC (NASA/GSFC/Arizona State University), pelo USGS Astrogeology. Cor dos minerais: Clementine UVVIS (NASA/USGS).
- Vale da Apollo 17: modelo de terreno e foto do DLR (Haase e outros), com imagens LROC NAC.
- Mapa da Terra e foto inicial da Lua: exemplos do globe.gl e do three-globe (licença MIT).
- three.js (licença MIT).
