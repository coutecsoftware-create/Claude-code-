# Século Errado na Lua
Jogo de exploração em 3D numa Lua em tamanho real (raio de 1.737,4 km, 1 unidade = 1 metro). Doze objetos de outros séculos caíram na Lua: procure com o pulso, sintonize no relógio e escolha o século certo. Abra `index.html` por um servidor local.

- `esfera.js`, `terreno.js`: a esfera e o relevo. O mapa real dá as formas grandes; abaixo de uns 10 km o detalhe é gerado por fórmula.
- `obra.js` (worker) e `chao.js`: malhas em 18 níveis de detalhe, sombras do Sol.
- `visual.js`: luz, solo, céu e materiais. `formas.js`, `pecas.js`: nave, jipe e rochas. `seculos.js`: os objetos fora do tempo. `astronauta.js`: o personagem.
- `jogo.js`: controles, física, câmera, pulso, relógio, álbum, órbita. `som.js`: sons.
- `node teste.mjs` confere o relevo.

## Créditos
- Personagem: proporções, olhos e bocas do motor "Histórias em código", Copyright 2026 LABS, https://github.com/paullabs. Uso e modificação livres com crédito; não pode ser vendido como produto.
- Mapas da Lua e da Terra: exemplos do globe.gl e do three-globe (licença MIT).
- three.js (licença MIT).
