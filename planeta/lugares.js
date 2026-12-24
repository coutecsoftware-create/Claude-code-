// Formações da Lua: [nome, latitude, longitude leste, diâmetro em km, 1 se for mar]. Coordenadas da nomenclatura da União Astronômica Internacional, arredondadas.
export const FORMAS = [
  ['Mar das Chuvas', 34.7, -14.9, 1146, 1], ['Mar da Serenidade', 27.3, 18.4, 674, 1], ['Mar da Tranquilidade', 8.3, 30.8, 876, 1], ['Mar das Crises', 16.2, 59.1, 556, 1], ['Mar da Fecundidade', -7.8, 53.7, 840, 1], ['Mar do Néctar', -15.2, 34.6, 340, 1], ['Mar das Nuvens', -20.6, -17.3, 715, 1], ['Mar dos Humores', -24.5, -38.6, 420, 1], ['Mar dos Vapores', 13.2, 4.1, 242, 1], ['Mar das Ilhas', 7.8, -30.6, 512, 1], ['Mar Conhecido', -10.5, -22.3, 350, 1], ['Oceano das Tormentas', 20.7, -56.7, 2592, 1], ['Mar Oriental', -19.9, -94.7, 294, 1], ['Mar de Moscou', 27.3, 148.1, 276, 1], ['Mar do Engenho', -33.2, 164.8, 282, 1], ['Mar Marginal', 12.6, 86.5, 358, 1], ['Mar de Smyth', -1.7, 87.1, 374, 1], ['Mar Austral', -47.8, 91, 997, 1], ['Mar de Humboldt', 56.9, 81.5, 231, 1],
  ['Cratera Tycho', -43.3, -11.4, 86], ['Cratera Copérnico', 9.6, -20.1, 96], ['Cratera Kepler', 8.1, -38, 30], ['Cratera Aristarco', 23.7, -47.5, 40], ['Cratera Platão', 51.6, -9.4, 101], ['Cratera Clavius', -58.6, -14.4, 231], ['Cratera Ptolomeu', -9.2, -1.8, 154], ['Cratera Langrenus', -8.9, 61.1, 132], ['Cratera Grimaldi', -5.4, -68.4, 173], ['Cratera Teófilo', -11.4, 26.4, 100], ['Cratera Arquimedes', 29.7, -4, 81], ['Cratera Gassendi', -17.6, -40.1, 111], ['Cratera Petavius', -25.1, 60.4, 184], ['Cratera Posidônio', 31.8, 29.9, 95], ['Cratera Schickard', -44.5, -55.3, 212],
  ['Cratera Tsiolkovsky', -20.4, 129.1, 185], ['Cratera Apollo', -36.1, -151.8, 524], ['Cratera Hertzsprung', 1.4, -128.7, 536], ['Cratera Korolev', -4, -157.4, 437], ['Cratera Gagarin', -20.2, 149.2, 265], ['Cratera Von Kármán', -44.8, 175.9, 180], ['Cratera Mendeleev', 5.7, 140.9, 313], ['Cratera Schrödinger', -75, 132.4, 312], ['Cratera Jackson', 22.4, -163.1, 71],
];
// Os sete pousos: seis com gente e o primeiro no lado oculto. [nome, latitude, longitude, ano, história, tipo]
export const POUSOS = [
  ['Apollo 11', .67, 23.47, 1969, 'Armstrong e Aldrin, os primeiros a pisar na Lua.', 1], ['Apollo 12', -3.01, -23.42, 1969, 'Pousou pertinho da sonda Surveyor 3.', 1], ['Apollo 14', -3.64, -17.48, 1971, 'Alan Shepard deu tacadas de golfe aqui.', 1], ['Apollo 15', 26.13, 3.63, 1971, 'O primeiro carro na Lua.', 2], ['Apollo 16', -8.97, 15.5, 1972, 'O primeiro pouso nas terras altas.', 2], ['Apollo 17', 20.19, 30.77, 1972, 'A última visita. Acharam solo laranja!', 2], ["Chang'e 4", -45.44, 177.6, 2019, 'O primeiro pouso no lado oculto.', 3],
];
const G = Math.PI / 180, KM = 1737.4;
export const direcao = (lat, lon) => { const c = Math.cos(lat * G); return [c * Math.cos(lon * G), Math.sin(lat * G), -c * Math.sin(lon * G)]; };
export const latlon = d => [Math.asin(Math.max(-1, Math.min(1, d[1]))) / G, Math.atan2(-d[2], d[0]) / G];
const DF = FORMAS.map(f => direcao(f[1], f[2])), ORDEM = FORMAS.map((_, i) => i).sort((a, b) => FORMAS[a][3] - FORMAS[b][3]);
// O nome do lugar: a menor formação que contém o ponto.
export function lugar(d, mar) {
  const [lat, lon] = latlon(d); for (const i of ORDEM) { const f = FORMAS[i], a = Math.acos(Math.min(1, d[0] * DF[i][0] + d[1] * DF[i][1] + d[2] * DF[i][2])) * KM; if (a < Math.max(f[3] / 2 * (f[4] ? 1.08 : 1.12), 34) && (!f[4] || mar || a < f[3] * (f[3] > 1200 ? .2 : .5))) return f[0]; }
  if (mar && lat > 48 && lat < 64 && Math.abs(lon) < 50) return 'Mar do Frio'; if (lat < -78) return 'Polo sul'; if (lat > 78) return 'Polo norte'; if (mar) return 'Mar lunar'; if (Math.acos(Math.min(1, d[0] * -.5907 + d[1] * -.7986 + d[2] * .1148)) * KM < 1150) return 'Bacia do Polo Sul-Aitken'; return Math.abs(lon) > 90 ? 'Lado oculto' : 'Terras altas';
}
