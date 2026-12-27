import type { Exercise } from './model.ts'

// Each row is a movement family, followed by the execution cue and a common error.
const families = `
615 1747 1414 257 f4 w63807725 w64498922 f91 f124 f127 w60642958-24 w60642958-69|Flexione quadris e joelhos juntos, apoie todo o pé e suba mantendo os joelhos na direção dos pés.|Levantar os calcanhares ou deixar os joelhos caírem para dentro.
371 374 375|Apoie a pelve no encosto e empurre a plataforma com os pés inteiros. Retorne de forma controlada.|Descolar o quadril do banco no final da descida.
73 537 75 1694 538 1660 1773 f93 f139 f140 w64498917-19|Estabilize os ombros, alinhe os punhos com os cotovelos e empurre a carga à frente do peito. Controle o retorno.|Dobrar os punhos ou usar impulso para inverter o movimento.
355 1138 2623 475 477 f142|Aproxime os cotovelos das costelas e mantenha o peito aberto. Controle a volta até estender os braços.|Balançar o corpo ou projetar o queixo para alcançar a barra.
1117 380 81 83 1928 448 1304 1725 2669 f57 f119 f137 f141 w64498930-20|Mantenha o tronco firme e conduza os cotovelos para trás. Volte sem perder o controle dos ombros.|Girar ou balançar o tronco para terminar a puxada.
348 349 1744 f92|Eleve os braços para os lados com os cotovelos levemente flexionados. Desça devagar.|Encolher os ombros ou usar balanço.
91 1192 272 465 95 275 92 584 f131 f133 f134|Dobre os cotovelos sem mover os ombros e retorne devagar. Mantenha os punhos alinhados.|Projetar o corpo para trás para vencer a carga.
1900 660 655 1509 1969|Estabilize os braços junto ao tronco e estenda os cotovelos. Controle a flexão na volta.|Usar o ombro para deslocar a carga.
507 184 630 f94 f120|Desloque o quadril para trás com a coluna estável. Empurre o solo e estenda os quadris para voltar.|Arredondar as costas ou inclinar o tronco para trás no topo.
294 f79 f81 f82|Apoie os pés e eleve a pelve até alinhar o tronco com as coxas. Desça com controle.|Arquear a lombar para ganhar altura.
238 1691 1922 1270 1690 f138|Com os cotovelos levemente dobrados, aproxime os braços em arco e reabra até uma amplitude confortável.|Dobrar e esticar os cotovelos a cada repetição.
246 211 245 1513 659 803 1480|Fixe os braços na posição demonstrada e mova apenas os antebraços ao flexionar e estender os cotovelos.|Abrir os cotovelos ou acelerar a descida perto da cabeça.
194 f147|Apoie bem as mãos, mantenha os ombros estáveis e dobre os cotovelos até a amplitude confortável. Empurre para voltar.|Descer além do controle dos ombros.
567 543 687 566 f90 f123 f132|Empurre a carga acima dos ombros com o abdômen firme. Retorne devagar com os punhos alinhados.|Arquear a lombar ou inclinar demais o corpo para trás.
1706 46 205 206 1593 802 w111464050 f56 f58 f125|Apoie toda a planta do pé da frente, dobre os dois joelhos e empurre o chão para subir.|Perder o equilíbrio ou deixar o joelho da frente entrar.
365 366 367 f95 f78|Aproxime os calcanhares dos glúteos dobrando os joelhos e controle a extensão.|Movimentar a pelve para completar a flexão.
1748 f89|Afaste as pernas contra a resistência e preserve o alinhamento do quadril durante o retorno.|Girar os pés e o tronco para conseguir maior abertura.
622 590 w60642712-10 w60642712-42 f96 f129|Empurre com a parte dianteira dos pés, eleve os calcanhares e retorne lentamente.|Quicar ou concentrar todo o peso na borda externa do pé.
12 f84|Aproxime as pernas em direção à linha central e retorne sem perder a estabilidade da pelve.|Girar o tronco ou soltar a resistência na volta.
161 1726|Com uma leve flexão fixa nos cotovelos, faça um arco com os braços em direção ao tronco.|Abrir as costelas para ganhar amplitude.
222 1775 82 f83|Afaste os braços e aproxime as escápulas com controle. Retorne sem elevar os ombros.|Jogar a cabeça para frente ou usar impulso.
256 1731|Eleve os braços à frente do corpo sem inclinar o tronco e retorne lentamente.|Balançar o quadril ou elevar os ombros.
572 570 575|Eleve os ombros na vertical e desça devagar com os braços estendidos.|Girar os ombros ou projetar o pescoço.
f0 f128|Alinhe o joelho com o eixo da máquina, estenda a perna e retorne controlando o rolo.|Tirar o quadril do assento ou chutar a carga.
f1 f23|Apoie o antebraço abaixo do ombro e sustente o corpo alinhado enquanto respira.|Deixar a pelve cair ou prender o ar.
f2 f29 w64498937 w60642869-25 w60642869-52 f80 f144 f145 f146|Com o tronco alinhado, aproxime o peito do apoio e empurre mantendo os cotovelos em diagonal.|Deixar o quadril cair ou avançar só a cabeça.
f3 f69 f72 f74 f75 f76 w60642672-12|Aproxime as costelas da pelve enquanto solta o ar e retorne sem relaxar de uma vez.|Puxar a cabeça ou criar impulso com o quadril.
f5 f6 f105 f107|Faça círculos suaves com a articulação indicada. Comece pequeno e aumente apenas se mantiver controle.|Acelerar ou mover o tronco junto.
f7 f8 f11 f109 w74139627-111|Apoie-se de forma estável e desenhe círculos pequenos e contínuos com a articulação indicada.|Forçar o fim do movimento ou perder o apoio.
f9|Em quatro apoios, alterne arredondar e estender suavemente a coluna no ritmo da respiração.|Jogar o pescoço para trás.
f10 f54|Avance alternando os apoios das mãos e dos pés, estabilizando o centro do corpo a cada passo.|Deixar a lombar ceder entre os apoios.
f12|Estenda a perna e incline o quadril ou eleve a coxa até sentir tensão leve atrás da perna.|Travar o joelho à força ou fazer balanços.
f13 f14 f18 f112 f114 f115|Estabilize o tronco e posicione o braço como na demonstração. Sustente uma tensão leve e respire.|Puxar a articulação com força ou elevar os ombros.
f15 f20|Alongue a coluna antes de mover o tronco. Sustente uma amplitude confortável sem prender a respiração.|Usar as mãos como alavanca para forçar a posição.
f16 w74139627-294|Com apoio estável, flexione o joelho e aproxime o calcanhar do quadril apenas até sentir tensão leve na coxa.|Puxar o tornozelo com força ou torcer o joelho.
f17 f118|Mantenha o calcanhar apoiado e avance o corpo devagar até sentir leve tensão na panturrilha.|Tirar o calcanhar do solo ou girar o pé para fora.
f19 f110 w74139627-624|Na posição de passada, alinhe a pelve e leve o quadril suavemente para a frente.|Arquear a lombar em vez de mover o quadril.
f21 f87 f130|Leve a coxa para trás mantendo a pelve nivelada e controle a volta.|Elevar a perna à custa da lombar.
f24|Em prancha alta, alterne os joelhos em direção ao peito com as mãos sob os ombros.|Saltar sem controle ou elevar demais a pelve.
f25 f51 f71 f73|Com o abdômen firme, gire o tronco de forma controlada acompanhando a resistência.|Puxar apenas com os braços ou torcer a lombar no impulso.
f26 f34|Ajuste o assento para manter leve flexão do joelho no ponto mais distante e pedale de modo regular.|Balançar os quadris para alcançar os pedais.
693|Conduza a barra perto do corpo, subindo os cotovelos somente até uma altura confortável.|Forçar os ombros no ponto mais alto.
909|Ajoelhado em apoio macio, incline o corpo alinhado para trás em pequena amplitude e retorne com controle.|Dobrar o quadril ou perder a capacidade de retornar.
w204009003 f148 f36 f37|Mantenha ritmo regular, passos leves e joelhos flexíveis nas aterrissagens.|Pousar com os joelhos rígidos ou perder a coordenação para acelerar.
w63884842 w63884839 w63884838|Apoie as mãos, leve os pés atrás até a prancha e retorne ao agachamento. Complete a variação mostrada.|Deixar o quadril cair na passagem para a prancha.
w162440159 w162440157|Estabilize os ombros na suspensão e eleve as pernas com o abdômen. Retorne sem balanço.|Usar impulso das pernas.
w63765020|Leve o quadril para trás e estenda-o com firmeza para impulsionar o peso, mantendo os braços relaxados.|Levantar o peso com os ombros ou hiperestender a coluna.
w64498911 w64498912-12 f52|Estabilize a carga na posição indicada, mantenha o tronco vertical e caminhe com passos curtos.|Inclinar o tronco para compensar o peso.
w63807731|Estabilize a passada antes de girar o tronco. Retorne ao centro antes de subir.|Rodar o joelho da frente junto com o tronco.
w63807743|Com o peso estável acima do ombro, desloque o quadril para o lado e incline o tronco sob controle.|Tentar tocar o chão perdendo o alinhamento da carga.
w60642751-13 w60642751-37|De bruços, alongue os membros e eleve-os pouco do solo. Retorne com controle.|Levantar demais o queixo ou comprimir a lombar.
w82334440-38 f39 f42 f43 f45 f46 f47 f48|Flexione quadris e joelhos, impulsione o chão e amorteça a aterrissagem antes do próximo salto.|Pousar com os joelhos rígidos ou desalinhados.
f30 f35|Apoie bem os pés nos pedais ou degraus e mantenha o tronco ereto em ritmo regular.|Transferir o peso do corpo para as mãos.
f31|Empurre com as pernas, estenda o quadril e puxe a alça. Retorne na ordem inversa.|Iniciar a puxada pelos braços.
f32 f33|Ajuste a velocidade gradualmente e mantenha os passos próximos do centro do corpo.|Apoiar o peso nas barras ou exagerar no comprimento da passada.
f38|Incline o corpo alinhado, estabilize as mãos e avance empurrando o solo em passos curtos.|Curvar as costas para empurrar.
f40 f41|Escolha uma caixa estável. Impulsione e pouse com os pés inteiros no topo. Desça com controle.|Aterrissar na borda ou usar altura excessiva.
f44|Com o corpo alinhado, empurre o solo com rapidez e amorteça a volta com os cotovelos.|Travar os cotovelos na aterrissagem.
f49 f50|Segure a bola com as duas mãos e lance na direção demonstrada em área livre.|Ficar na trajetória do rebote ou perder o controle do tronco.
f53 f126|Apoie um pé inteiro no banco ou caixa e suba usando a perna apoiada. Desça devagar.|Impulsionar o corpo com a perna que ficou no chão.
f55|Complete a flexão e abra o tronco para o lado sobre o braço de apoio estável.|Girar antes de firmar o apoio.
f59 f77|Na prancha, traga os joelhos ao peito e estenda as pernas controlando o apoio móvel.|Deixar o quadril desabar ao estender.
f60 f61 f63 f67|Aproxime as costelas do quadril do lado trabalhado e retorne com controle.|Tracionar o pescoço para elevar o tronco.
f62 f64|De costas, mova os membros mantendo o abdômen ativo. Reduza a amplitude se perder o apoio do tronco.|Arquear as costas para aproximar a perna do chão.
f65 f66 f68|Aproxime as pernas do tronco usando o abdômen e controle a descida.|Balançar as pernas para ganhar velocidade.
f70|Empurre a alça à frente do peito e resista à rotação da polia.|Deixar a cintura girar em direção à carga.
f85 f86|Mantenha o cotovelo junto ao tronco e gire o antebraço contra a tensão do elástico.|Descolar o cotovelo do corpo ou girar o tronco.
f88|Eleve o joelho contra a resistência sem inclinar o corpo e controle a descida.|Levar a pelve para trás para facilitar.
f97 f98 f99 f100 f101 f102|Apoie a região muscular no rolo e deslize devagar, ajustando a pressão com os outros apoios.|Passar diretamente sobre articulações, coluna ou pontos de dor aguda.
f103 f104 f108|Mova os braços e o tronco suavemente na direção indicada, respirando em cada repetição.|Forçar a amplitude com impulso.
f106|Com apoio estável, balance uma perna para a frente e retorne sem mover o tronco.|Arredondar as costas para elevar o pé.
f111 f113|Aproxime o tronco e as coxas até uma posição confortável. Relaxe os ombros e respire.|Forçar a flexão ou prender o ar.
f116 f117|Apoie a pelve e aproxime-se da posição demonstrada gradualmente. Se houver ajuda, indique o limite confortável.|Pressionar os joelhos ou insistir apesar de dor.
f121|Passe o peso entre as pernas em oito com quadris para trás e troca de mãos controlada.|Arredondar a coluna para alcançar o peso.
f122|Agache com o peso próximo ao ombro e use a subida para iniciar o desenvolvimento.|Arquear a lombar no final da extensão.
f135 f136|Apoie o antebraço e mova apenas o punho contra a resistência. Volte lentamente.|Retirar o antebraço do apoio.
f143|Em suspensão, mantenha os cotovelos estendidos e afaste os ombros das orelhas. Retorne com controle.|Transformar a retração em uma puxada com os braços.
w121600435-0|Deitado no rolo, alcance o teto com a mão, movendo a escápula sem dobrar o cotovelo.|Girar o tronco para aumentar o alcance.
w74139627-209|Na posição do pombo, distribua o apoio nas mãos e mova a pelve devagar dentro da amplitude confortável.|Comprimir ou torcer o joelho dianteiro.
w74139627-358 w74139627-415|Em afundo, estabilize o pé da frente e mova o quadril ou gire o tórax conforme a demonstração.|Perder o alinhamento do joelho da frente ao mover o tronco.
pm001|Apoie todo o pé no centro de um banco baixo e firme. Suba, aproxime o outro pé e desça com controle. Alterne o lado de início.|Impulsionar com o pé de trás ou deixar o joelho da frente cair para dentro.
pm002|Marche no lugar elevando um joelho de cada vez. Avance o braço oposto e mantenha o tronco ereto.|Inclinar o tronco para trás ao elevar a coxa.
pm003|Sente com os joelhos dobrados e os pés afastados. Deixe os dois joelhos girarem para o mesmo lado. Passe pelo centro e mude de lado sem forçar.|Pressionar os joelhos contra o chão ou perder o apoio dos quadris.
pm004|Deite de costas e apoie o tornozelo sobre a coxa oposta, acima do joelho. Segure por trás da coxa e aproxime-a do peito sem tirar a cabeça do chão.|Empurrar a articulação do joelho ou puxar o pescoço.
pm015|Sente na borda de um banco firme. Eleve um joelho e o braço do mesmo lado, retorne e alterne mantendo o tronco ereto.|Tombar o tronco para o lado ou perder o contato do outro pé com o solo.
`
const cues = new Map<string, { family: string; execution: string; mistake: string }>()
for (const row of families.trim().split('\n')) {
  const [family, execution, mistake] = row.split('|')
  for (const id of family.split(' ')) cues.set(id, { family, execution, mistake })
}
export function technique(id: string) {
  return cues.get(id)
}
export function alternatives(exercise: Exercise, library: Exercise[]) {
  const family = technique(exercise.id)?.family
  if (!family) return []
  return library.filter(
    (e) => e.id !== exercise.id && e.equipment !== exercise.equipment && technique(e.id)?.family === family,
  )
}
