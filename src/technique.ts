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
pm005|Dê um passo lateral enquanto eleva os braços pelos lados. Volte ao centro, baixe os braços e troque a perna.|Tirar os dois pés do chão ao trocar de lado.
pm006|Transfira o peso para o lado e aproxime o outro pé com um toque leve. Inverta o sentido mantendo os joelhos soltos.|Cruzar os pés ou arrastar a perna que acompanha.
pm007|Corra no lugar com passadas curtas. Dobre alternadamente os joelhos, levando cada calcanhar para trás sem inclinar o peito.|Projetar os joelhos à frente ou arquear a lombar para alcançar o glúteo.
pm008|Em guarda, avance em passos curtos. Alterne socos à frente com leve rotação do tronco e traga a mão de volta ao rosto. Recue com a mesma base.|Travar os cotovelos ou cruzar as pernas ao recuar.
pm009|Na prancha alta, leve um joelho em direção ao cotovelo oposto. Estenda a perna e repita a diagonal do outro lado.|Deslocar todo o quadril de um lado para o outro.
pm010|Abra um passo para o lado, flexione quadril e joelhos e alcance o chão perto do pé. Volte ao centro e alterne. Reduza o alcance se perder a postura.|Arredondar a coluna para tocar o chão ou deixar o joelho cair para dentro.
pm011|Gire a corda pelos punhos. Dê pequenos saltos e alterne o pé que recebe o peso a cada passagem. Aterrisse com o joelho flexível.|Saltar alto demais ou esticar os joelhos na aterrissagem.
pm012|Após um salto baixo, junte as mãos de um lado e faça uma volta da corda por fora dos pés. Reabra as mãos para saltar e pouse suavemente.|Reabrir os braços antes de a corda completar o giro lateral.
pm013|Flexione os joelhos e leve o quadril para trás enquanto estende os braços à frente. Ao ficar em pé, alcance o alto com as duas mãos.|Abrir as costelas e arquear a lombar ao alcançar o alto.
pm014|Delimite duas marcas em piso livre. Acelere gradualmente, reduza a passada antes da marca e mude de direção com passos curtos para retornar.|Girar o corpo inteiro sobre um pé preso ao chão.
pm015|Sente na borda de um banco firme. Eleve um joelho e o braço do mesmo lado, retorne e alterne mantendo o tronco ereto.|Tombar o tronco para o lado ou perder o contato do outro pé com o solo.
pm016|Dê dois passos diagonais à frente para abrir a base. Recue um pé de cada vez até juntar a base e repita alternando a liderança.|Virar os joelhos para dentro ao abrir o passo.
pm017|De frente para um degrau baixo e firme, toque o topo com a ponta de um pé. Volte ao solo e alterne sem subir o corpo no degrau.|Transferir o peso sobre uma plataforma instável ou bater o pé no degrau.
pm018|Dê um passo para o lado, firme o pé e eleve o joelho da perna que acompanha. Abaixe o pé e mude de direção.|Inclinar o tronco sobre a perna de apoio para elevar o joelho.
pm019|Deite de lado com quadris e joelhos dobrados e mãos sobrepostas. Abra o braço de cima em arco, acompanhando-o com o olhar. Volte sem separar os joelhos.|Girar a pelve junto com o tórax para levar a mão ao chão.
pm020|De quatro, abra um braço e depois passe-o por baixo do braço de apoio. Aproxime o ombro do chão, volte sem pressa e troque o lado.|Deslocar todo o peso para a cabeça ou tirar o quadril de cima dos joelhos.
pm021|Em meio-ajoelhado de frente para a parede, avance o joelho da frente na direção do segundo dedo. Aproxime-o da parede com o calcanhar apoiado e recue.|Levantar o calcanhar para fazer o joelho chegar mais longe.
pm022|Segure um apoio firme. Passe uma perna à frente da outra e abra-a para o lado, com o pé livre do chão. Aumente o arco aos poucos.|Girar a bacia ou inclinar o tronco para aumentar o balanço.
pm023|Apoie as costas na parede com os cotovelos dobrados. Deslize os braços para cima e retorne até a altura dos ombros, respeitando a amplitude confortável.|Afastar a lombar da parede ou encolher os ombros.
pm024|Com três apoios no solo, estenda o braço livre e desenhe um círculo lento pelo lado do corpo. Repita no sentido inverso antes de trocar o braço.|Rodar todo o tronco para ampliar o círculo do braço.
pm025|Abra a base e agache até uma posição estável. Deixe uma mão junto ao pé e abra o outro braço para cima, girando o tórax. Volte e alterne.|Perder o apoio dos calcanhares ou unir os joelhos ao girar.
pm026|Deite com o rolo transversal sob a região das escápulas. Sustente a cabeça nas mãos e abra o peito sobre o rolo. Retorne devagar com os pés apoiados.|Posicionar o rolo sob o pescoço ou compensar arqueando a lombar.
pm027|Segure a faixa com as mãos bem afastadas. Leve-a da frente do corpo até acima da cabeça e, se confortável, um pouco atrás. Faça o trajeto inverso.|Forçar a passagem atrás do corpo com as mãos muito próximas.
pm028|De frente para a parede, coloque a faixa em torno dos punhos. Mantenha leve tensão para fora enquanto desliza as mãos para cima e para baixo.|Deixar os punhos se aproximarem ou empurrar o abdômen para a frente.
pm029|Ajoelhe diante de um banco estável e apoie os cotovelos. Com o quadril recuado, gire o peito suavemente de um lado ao outro, acompanhando com os antebraços.|Levar a pelve para o lado ou forçar o ombro contra o banco.
pm030|Apoie as mãos com os dedos para a frente. Transfira o peso aos poucos para a frente e para trás, mudando o ângulo dos punhos sem tirar as palmas do solo.|Despejar o peso de uma vez sobre os punhos.
pm031|Sente no chão, apoie as mãos atrás do corpo e tire um pé do solo. Desenhe círculos com a ponta do pé mantendo a perna estável. Inverta o sentido e troque de pé.|Girar o joelho e a coxa junto com o pé.
pm032|Com ambos os pés apoiados, levante os dedos de um pé sem tirar o antepé do chão. Relaxe os dedos e troque de lado.|Erguer toda a parte da frente do pé em vez de mover os dedos.
pm033|Comece em quatro apoios, vire a ponta dos pés para o chão e empurre o piso com as mãos. Eleve o quadril para cima e para trás. Flexione os joelhos para retornar.|Tentar apoiar os calcanhares à força e arredondar a coluna.
pm034|Em quatro apoios, estenda uma perna para o lado e mantenha o pé apoiado. Recue a pelve na direção do calcanhar da perna dobrada e volte.|Torcer o quadril ou bloquear com força o joelho da perna aberta.
pm035|Com os cotovelos junto ao corpo, estenda os dedos. Feche as mãos aos poucos, mantendo os polegares por fora. Reabra sem pressa.|Dobrar os punhos ou apertar os dedos até sentir desconforto.
pm036|Fique ao lado de um banco baixo, largo e firme. Plante todo o pé mais próximo no banco e empurre para subir. Aproxime o outro pé e desça devagar pelo mesmo lado.|Apoiar só a borda do pé no banco ou saltar com a perna de baixo.
pm037|Sente num banco firme com um pé sob o joelho. Deixe o outro à frente sem apoiar o peso nele. Incline o peito, empurre o pé de base e levante. Sente de novo com controle.|Ganhar embalo com o tronco ou despencar no banco.
pm038|Apoie as duas mãos em um banco firme. Leve uma perna para trás, flexione os joelhos e volte empurrando o pé da frente. Ajuste a distância para manter as mãos apoiadas.|Sustentar o corpo só nos braços ou rodar a pelve na descida.
pm039|Comece com mãos e pontas dos pés no chão e joelhos pouco elevados. Avance em passos curtos com uma mão e o pé oposto. Alterne sem balançar o quadril.|Levantar demais os quadris ou aproximar os joelhos do peito a cada passo.
pm040|Sente, apoie as mãos atrás do corpo e firme os pés. Tire a pelve do chão e caminhe em passos curtos, alternando mão e pé opostos.|Deixar o quadril arrastar ou forçar os punhos numa posição desconfortável.
pm041|Parta de joelhos. Plante um pé à frente, distribua o peso nele e suba até os pés ficarem lado a lado. Desça em ordem inversa e troque a perna da frente.|Apoiar apenas a ponta do pé da frente ou bater o joelho na descida.
pm042|Apoie as mãos e as pontas dos pés. Tire os joelhos do chão e desloque uma mão e o pé oposto de lado. Aproxime os outros apoios e volte pelo mesmo caminho.|Cruzar mãos e pés ou inclinar a pelve a cada passo.
pm043|Posicione a faixa acima dos joelhos. Flexione um pouco as pernas, abra um passo na diagonal e aproxime o outro pé sem perder a tensão. Recue com controle.|Deixar os joelhos fecharem quando os pés se aproximam.
pm044|Prenda a faixa em um ponto firme à altura da cintura. De lado para a ancoragem, marche para longe dela e retorne aos poucos, com o tronco alto.|Deixar a faixa puxar o corpo na volta ou inclinar-se contra a resistência.
pm045|Com a faixa ancorada atrás à altura do peito, dê um passo à frente. Flexione os joelhos, empurre as mãos à frente e recolha-as antes de voltar à base.|Estender os braços sem estabilizar a passada ou arquear a lombar.
pm046|Confira a ancoragem e segure as alças à frente. Leve o quadril para trás e para baixo, deixando os braços se estenderem. Suba pressionando os pés no solo.|Puxar o corpo com os braços ou tirar os calcanhares do chão.
pm047|De frente para a ancoragem firme, segure as alças e leve um pé para trás. Dobre os joelhos e empurre o solo com o pé da frente para voltar.|Girar a perna da frente para dentro ou depender da tração dos braços.
pm048|De costas para o ponto de fixação, segure as alças e incline o corpo em linha reta. Dobre os cotovelos para aproximar o peito das mãos e empurre para retornar.|Deixar a cintura ceder ou abrir os cotovelos na linha dos ombros.
pm049|Pratique sem carga e com supervisão. Deitado, flexione o joelho do lado do braço vertical. Suba pelo cotovelo e pela mão opostos, eleve a pelve, passe a perna livre por baixo e fique de joelho. Levante e inverta as etapas.|Perder o alinhamento do punho sobre o ombro ou pular o apoio intermediário.
pm050|Segure a alça com uma mão. Recue o quadril para passar o peso entre as coxas e estenda os quadris para impulsioná-lo até a altura do peito. Amorteça a volta com o quadril.|Puxar com o ombro ou deixar a carga girar o tronco.
pm051|Com os pés afastados, leve o quadril para trás e segure a alça com as duas mãos. Estenda pernas e quadril e conduza os cotovelos para fora até o peso chegar ao peito. Refaça o caminho.|Iniciar a puxada com os braços ou forçar os cotovelos acima da linha dos ombros.
pm052|Acomode os halteres perto dos ombros com os punhos alinhados. Caminhe em passos regulares, mantendo as costelas sobre a pelve e os pesos estáveis.|Inclinar para trás ou deixar um peso descer mais que o outro.
pm053|Segure um halter ao lado da coxa. Eleve os joelhos alternadamente sem se inclinar para o lado da carga. Repita com o halter na outra mão.|Apoiar o peso na perna ou subir um ombro ao marchar.
pm054|Segure as laterais da alça diante do peito. Eleve um joelho sem aproximar a carga da coxa. Recoloque o pé no chão e alterne.|Afastar o peso do peito ou inclinar o tronco para trás.
pm055|Sente e junte as plantas dos pés. Segure os tornozelos e incline o tronco a partir do quadril, deixando os joelhos abrirem pelo próprio peso. Respire.|Empurrar os joelhos com os cotovelos ou insistir se sentir dor na virilha.
pm056|Coloque o antebraço no batente, com o cotovelo perto da altura do ombro. Avance levemente o corpo e gire o peito para longe do apoio até sentir tensão suave. Troque o lado.|Empurrar o ombro para a frente ou usar um batente solto.
pm057|De quatro, leve os quadris em direção aos calcanhares. Caminhe com as mãos para um lado e respire, alongando o outro lado do tronco. Volte pelo centro e troque.|Tirar a pelve do centro e girar o corpo inteiro ao levar as mãos para o lado.
pm058|Afaste os pés e transfira o peso para um lado, dobrando o joelho desse lado. Mantenha a outra perna longa e o pé apoiado. Sustente com tensão leve e troque.|Inclinar o joelho dobrado para dentro ou insistir em abrir mais os pés.
pm059|Deite de costas e passe uma faixa íntegra pela planta do pé. Eleve a perna com o joelho destravado e use a faixa apenas para sustentar a posição confortável.|Puxar a perna com força ou enrolar a faixa frouxa perto dos dedos.
pm060|Estenda um braço à frente com a palma para cima. Com a outra mão, leve suavemente os dedos para baixo e para trás até perceber tensão na face interna do antebraço.|Forçar o cotovelo ou puxar um dedo isoladamente.
pm061|Estenda o braço com a palma voltada para baixo. Curve a mão em direção ao chão e use a outra mão sobre o dorso para sustentar uma flexão suave.|Torcer o punho para o lado ou comprimir os dedos com força.
pm062|Sente com a coluna alta e os ombros relaxados. Aproxime lentamente uma orelha do ombro sem rodar o rosto. Respire e repita para o outro lado.|Puxar a cabeça com a mão ou elevar o ombro na direção da orelha.
pm063|Sente com as pernas cruzadas em posição confortável. Leve o tronco à frente pelo quadril e apoie as mãos sem tirar a pelve do chão. Troque a perna que fica à frente.|Pressionar os joelhos ou curvar apenas o pescoço para descer.
pm064|Apoie as mãos na parede. Recue o quadril com os joelhos soltos e leve o peito em direção ao chão entre os braços. Pare em uma tensão confortável.|Acentuar o arco lombar ou forçar os ombros além do alcance disponível.
pm065|Segure um apoio estável. Leve um pé um pouco para trás e encoste de leve a parte de cima dos dedos no chão. Mantenha o peso na perna da frente e troque.|Transferir o peso para os dedos dobrados ou virar o tornozelo para o lado.
pm066|Em pé, dê saltitos baixos usando principalmente os tornozelos. Amorteça cada contato com os joelhos soltos e repita no mesmo lugar.|Travamento dos joelhos ou perda de controle na aterrissagem.
pm067|Com os pés próximos, salte lateralmente sobre uma linha. Pouse nos dois pés, absorva o contato e inverta a direção mantendo o tronco estável.|Aterrissar com mais peso em uma perna ou deixar os joelhos se unirem.
pm068|Fique atrás de uma linha no chão. Salte para a frente com os dois pés, estabilize o contato e salte de volta. Use distâncias curtas.|Pousar com as pernas rígidas ou recuar sem espaço livre.
pm069|Flexione quadris e joelhos enquanto leva os braços para trás. Lance os braços à frente e para cima ao saltar. Aterrisse nos dois pés, dobrando as pernas para absorver o impacto.|Perder o alinhamento dos joelhos ou iniciar outro salto sem recuperar a base.
pm070|Comece em dois pés. Salte uma distância curta à frente, receba o peso em um pé com quadril e joelho flexíveis e estabilize antes de apoiar o outro pé. Alterne a recepção.|Tentar ganhar distância antes de conseguir frear sobre um pé.
pm071|Impulsione-se lateralmente a partir dos dois pés e pouse na perna do lado do deslocamento. Amorteça a queda e sustente o equilíbrio antes de voltar andando.|Inclinar o tronco para além do apoio ou deixar o joelho cair para dentro.
pm072|Com as mãos junto ao peito, agache e faça uma pausa imóvel. Salte verticalmente sem afundar de novo. Flexione quadris e joelhos para aterrissar e recupere a postura.|Fazer um segundo impulso na pausa ou bater os calcanhares ao pousar.
pm073|Fique em uma caixa baixa e estável. Dê um passo para fora sem saltar para cima. Pouse nos dois pés ao mesmo tempo e absorva a queda até estabilizar.|Saltar para ganhar altura ou emendar outro salto logo depois do contato.
pm074|Apoie as mãos abaixo dos ombros e afaste os pés para obter estabilidade. Toque um ombro com a mão oposta, volte ao solo e alterne.|Girar o quadril a cada troca de mão.
pm075|De lado, alinhe o cotovelo sob o ombro e apoie a borda do pé. Eleve a pelve até alinhar o corpo. Baixe com controle e repita antes de trocar o lado.|Rodar o peito para o chão ou afundar no ombro de apoio.
pm076|De quatro, coloque as mãos sob os ombros e os joelhos sob o quadril. Vire os dedos dos pés para o chão e eleve os joelhos poucos centímetros. Respire sem alterar a posição.|Subir demais o quadril ou deixar a lombar ceder.
pm077|Parta da prancha nos antebraços. Apoie uma mão e depois a outra até estender os braços. Retorne um antebraço por vez. Alterne o braço que inicia a subida.|Balançar a pelve ou apoiar as mãos muito à frente dos ombros.
pm078|Deitado, aproxime as costelas da pelve e eleve os ombros. Alongue os braços junto à cabeça e abaixe as pernas só até onde a lombar continua apoiada. Sustente respirando.|Abaixar os pés além do controle lombar ou prender o ar.
pm079|Deite de costas com as pernas elevadas. Estenda os braços em direção aos pés e tire as escápulas do chão enquanto solta o ar. Retorne devagar.|Balançar as pernas ou lançar a cabeça para a frente.
pm080|Na prancha de antebraços, firme o abdômen e eleve um pé poucos centímetros. Recoloque-o no solo antes de levantar o outro. Mantenha os quadris nivelados.|Subir tanto a perna que a lombar arqueia.
pm081|Apoie o antebraço e o joelho de baixo dobrado. Eleve o quadril mantendo a perna de cima estendida. Sustente a linha entre ombro, quadril e joelho e troque o lado.|Deixar o ombro encolher ou levar a pelve para trás.
pm082|De costas, eleve um joelho sobre o quadril e apoie a mão oposta na coxa perto do joelho. Faça forças iguais em sentidos contrários sem mover a perna. Respire e troque.|Elevar a cabeça ou soltar o pé de apoio durante a pressão.
pm083|Deite com os braços ao lado do corpo. Eleve as duas pernas juntas e desça lentamente enquanto consegue manter a lombar apoiada. Dobre um pouco os joelhos se necessário.|Deixar a lombar sair do chão para baixar mais os pés.
pm084|De bruços sobre os antebraços, abra um joelho para o lado. Apoie a parte interna da coxa no rolo e desloque o corpo de lado em trajetos curtos, com pressão leve.|Passar o rolo pela virilha ou diretamente sobre o joelho.
pm085|Deite de lado com o braço de baixo estendido. Posicione o rolo sob a lateral muscular das costas e use os apoios para rolar devagar em uma faixa curta.|Comprimir a axila ou insistir em pontos de dor aguda.
pm086|Apoie-se de lado no antebraço e coloque a parte muscular externa da perna sobre o rolo. Use o outro pé para controlar a pressão e deslize alguns centímetros.|Rolar sobre a lateral óssea do joelho ou sobre o tornozelo.
pm087|Sente com os joelhos destravados e a faixa bem assentada nas plantas dos pés. Puxe as mãos para as costelas levando os cotovelos para trás. Estenda os braços com controle.|Inclinar o corpo para trás ou prender a faixa perto da ponta dos pés.
pm088|Fixe a faixa em ponto alto e estável. De joelhos, estenda os braços na direção da ancoragem. Traga os cotovelos para baixo ao lado do tronco e retorne devagar.|Usar o peso do tronco para puxar a faixa ou elevar os ombros.
pm089|Ancore a faixa atrás do peito em ponto firme. Com um pé à frente, empurre as mãos para a frente na altura do peito. Dobre os cotovelos para voltar com controle.|Arquear as costas ou deixar os cotovelos voltarem além da amplitude confortável.
pm090|Pise no meio da faixa com os dois pés. Mantenha os cotovelos junto do tronco e leve as mãos em direção aos ombros. Estenda os braços aos poucos.|Levar os cotovelos para a frente ou balançar o tronco.
pm091|Prenda a faixa no alto e mantenha os cotovelos ao lado das costelas. Estenda os braços levando as mãos na direção das coxas. Retorne sem mover os ombros.|Projetar os cotovelos para trás para esticar mais a faixa.
pm092|Com a faixa acima dos tornozelos, segure um apoio estável. Afaste uma perna para o lado sem girar o pé e controle a aproximação. Troque o lado.|Inclinar o tronco para o lado oposto ou apontar os dedos para fora.
pm093|Ajuste a miniband acima dos joelhos. Agache com o quadril para trás mantendo leve pressão para fora. Pressione o piso para subir sem mudar a direção dos joelhos.|Ceder à tração da faixa e aproximar os joelhos na subida.
pm094|De costas, ajuste a miniband acima dos joelhos e apoie os pés. Mantenha a abertura das coxas ao elevar a pelve até alinhar joelhos, quadris e ombros. Desça com controle.|Arquear a lombar ou deixar os joelhos se tocarem.
pm095|Fique de costas para o banco com uma perna estendida à frente. Flexione a perna de apoio até tocar o assento de leve. Empurre o chão para subir sem transferir o peso ao banco.|Sentar todo o peso no banco para ganhar impulso ou desviar o joelho para dentro.
pm096|Apoie as mãos próximas sobre um banco firme e alinhe o tronco com as pernas. Dobre os cotovelos junto às costelas até aproximar o peito do apoio. Empurre para voltar.|Abrir os cotovelos para os lados ou deixar a pelve baixar antes do peito.
pm097|De costas, apoie um calcanhar na bola e eleve a pelve. Com a outra perna no ar, dobre o joelho para rolar a bola para perto. Estenda aos poucos e troque a perna.|Deixar a pelve rodar ou perder o controle da bola ao estender o joelho.
pm098|Abra a base e leve o quadril para trás e para um lado. Dobre o joelho desse lado mantendo os dois pés apoiados. Volte ao centro e alterne.|Tirar o pé da perna estendida do piso ou girar o tronco na descida.
pm099|Passe um pé em diagonal atrás do outro. Dobre os joelhos sem rodar a pelve e empurre com o pé da frente para voltar. Troque a diagonal.|Cruzar além da mobilidade disponível e desalinhar o joelho da frente.
pm100|Com um pé à frente e outro atrás, mantenha a base fixa. Flexione os joelhos descendo o corpo entre os pés. Suba sem mudar a distância entre eles.|Apoiar os pés na mesma linha estreita ou levantar o calcanhar da frente.
pm101|Abra bastante os pés e agache sobre uma perna. Mantenha o calcanhar da outra apoiado e gire a ponta do pé para cima. Volte pelo centro e alterne sem forçar a amplitude.|Afundar além do controle do quadril ou tirar o calcanhar da perna flexionada.
pm102|Deite de lado, cruze a perna de cima e firme o pé à frente. Eleve a perna de baixo estendida e abaixe-a com controle antes de trocar o lado.|Rodar o tronco para trás ou impulsionar a perna com o pé de apoio.
pm103|Deite de lado com a pelve alinhada e as pernas longas. Eleve a perna de cima para o lado sem virar a ponta do pé e retorne devagar. Repita do outro lado.|Levar a perna para a frente ou girar o peito em direção ao teto.
pm104|Segure um apoio para equilíbrio e tire um pé do solo. Eleve o calcanhar da perna de base, faça uma breve pausa e desça sem quicar. Troque o lado.|Virar o tornozelo para fora ou puxar o corpo pelo apoio.
pm105|Eleve o quadril formando um V invertido com as mãos firmes no piso. Dobre os cotovelos aproximando a cabeça do chão entre as mãos. Empurre o piso para voltar.|Apoiar peso sobre a cabeça ou deixar os cotovelos abrirem demais.
pm106|Na prancha alta, mantenha os cotovelos estendidos. Aproxime as escápulas deixando o peito descer um pouco. Empurre o piso para afastá-las novamente.|Dobrar os cotovelos como numa flexão comum ou mover a pelve.
pm107|Deite de bruços com a testa apoiada nas mãos. Contraia os glúteos e tire as coxas poucos centímetros do chão sem levantar a pelve. Desça devagar.|Buscar altura arqueando a lombar ou lançar as pernas.
pm108|De costas, junte as plantas dos pés e deixe os joelhos abrirem. Eleve a pelve contraindo os glúteos e volte ao chão sem mudar a abertura.|Forçar os joelhos contra o piso ou hiperestender a lombar.
pm109|Apoie as costas na parede e avance os pés. Com os calcanhares no chão, levante a parte da frente dos dois pés e desça devagar.|Empurrar o quadril para fora da parede ou dobrar apenas os dedos.
pm110|Eleve o quadril em ponte. Dê passos curtos com os calcanhares para afastar os pés da pelve. Retorne pelos mesmos passos antes de baixar o quadril.|Afastar tanto os pés que a pelve cai ou gira.
`
const cues = new Map<string, { family: string; execution: string; mistake: string }>()
for (const row of families.trim().split('\n')) {
  const [family, execution, mistake] = row.split('|')
  for (const id of family.split(' ')) cues.set(id, { family, execution, mistake })
}
// Equipment alternatives share a family while keeping movement-specific guidance.
const variations = [
  'f148 pm011 pm012',
  'f24 pm009',
  'f53 pm036',
  'f54 pm039 pm042',
  'f4 pm046 pm093',
  'f56 pm038 pm047 pm099 pm100',
  'f2 pm048 pm096',
  'f52 pm052',
  'f12 pm059',
  'f111 pm057',
  'f1 pm075 pm080 pm081',
  'f3 pm079',
  'f57 pm087',
  'f142 pm088',
  'f139 pm089',
  'f131 pm090',
  '660 pm091',
  'f89 pm092 pm103',
  'f82 pm094 pm108',
  'f95 pm097',
  'f84 pm102',
  'f96 pm104',
  'pm023 pm028',
  'pm037 pm095',
  'pm053 pm054',
  'pm074 pm077',
  'pm098 pm101',
]
for (const row of variations) {
  const ids = row.split(' ')
  const members = new Set(ids.flatMap((id) => cues.get(id)?.family.split(' ') ?? []))
  const family = [...members].join(' ')
  for (const id of members) cues.get(id)!.family = family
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
