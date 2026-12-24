// O que o astronauta diz. Frases curtas, sorteadas sem repetir a última.
export const FALAS = {
  chegou: ['Pisei! E dessa vez no século certo.', 'Que silêncio bom.', 'Um pequeno passo, um pulo enorme.'],
  achou: ['Opa! Isso não é daqui.', 'Tem coisa velha por perto.', 'Meu relógio enlouqueceu!'],
  nada: ['Aqui só tem poeira.', 'Nada. Só pedra e mais pedra.'],
  toca: ['Quase no tempo certo!', 'Isso! Segura aí!', 'Tá voltando pro presente!'],
  errouDial: ['Ih, escapou o ponteiro.', 'Relógio teimoso!', 'Essa doeu no pulso.'],
  escapou: ['Ei, volta aqui!', 'Sumiu! Procura de novo!', 'Ele fugiu no tempo!'],
  fugiu: ['Esse aí é ligeiro!', 'Ele corre de mim!', 'Vem cá, seu fujão!'],
  cansou: ['Cansou, né? Agora fica.', 'Peguei você!'],
  errado: ['Século errado! De novo não...', 'Hum, não era desse século.', 'Vou estudar mais história.'],
  portal: ['Olha lá o século dele!', 'Boa viagem, amigo!', 'Manda lembranças!'],
  certo: ['Mais um no tempo certo!', 'Século certo! Finalmente!', 'Eu sou bom nisso!'],
  limpo: ['Região limpa. Bora pra outra!', 'Tudo no seu tempo por aqui.'],
  jipe: ['Segura que eu dirijo!', 'Sem sinal, sem multa!'],
  salto: ['Eu tô voando!', 'Uhuuu!', 'Gravidade? Que gravidade?'],
  semLuz: ['Preciso de um solzinho.', 'Acabou a bateria...'],
  ouro: ['Ouro! Chama o pódio!', 'O mais rápido da Lua!'], fim: ['Cheguei! Dá pra ir mais rápido.', 'Quase ouro!'], perdeu: ['Ué, cadê a pista?'],
  pousoReal: ['Alguém já passou por aqui...', 'História de verdade!'],
  parado: ['Oi! Tá me vendo?', 'A Terra é bonita daqui.', 'Será que chove hoje?', 'Alguém viu meu café?', 'Tô te esperando, viu?', 'Esse capacete coça.'],
  missao: ['Missão cumprida!', 'Essa entra pra história. De novo.'],
};
const ultima = {}; export const sorteiaFala = k => { const l = FALAS[k] || [k]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === ultima[k]) i = (i + 1) % l.length; ultima[k] = i; return l[i]; };
