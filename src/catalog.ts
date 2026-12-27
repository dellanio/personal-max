import type { Exercise } from './model.ts'
const source = `
615|Agachamento livre|Quadríceps|Barra|squat pernas agacho
371|Leg press 45°|Quadríceps|Máquina|legpress pernas
73|Supino reto com barra|Peito|Barra|bench press peitoral
355|Puxada frontal|Costas|Polia|pulldown puxada alta dorsal
1117|Remada baixa|Costas|Polia|remada sentada cabo
348|Elevação lateral|Ombros|Halteres|deltoide lateral raise
91|Rosca direta|Bíceps|Barra|curl
1900|Tríceps corda|Tríceps|Polia|pushdown pulley
507|Stiff com barra|Posteriores|Barra|terra romeno stiff isquiotibiais
294|Elevação pélvica|Glúteos|Barra|hip thrust
537|Supino inclinado com halteres|Peito|Halteres|peitoral
238|Crucifixo reto|Peito|Halteres|fly peitoral
1691|Crossover na polia alta|Peito|Polia|crucifixo peitoral cross over
246|Tríceps testa|Tríceps|Barra|barra w skullcrusher
194|Mergulho nas paralelas|Tríceps|Peso corporal|dips
660|Tríceps na polia|Tríceps|Polia|pushdown pulley barra
567|Desenvolvimento com halteres|Ombros|Halteres|shoulder press
75|Supino reto com halteres|Peito|Halteres|peitoral
1694|Supino na máquina|Peito|Máquina|peitoral
1747|Agachamento no Smith|Quadríceps|Máquina|agacho pernas
1706|Agachamento búlgaro|Glúteos|Halteres|afundo unilateral
365|Mesa flexora|Posteriores|Máquina|flexão de joelho deitado
1748|Cadeira abdutora|Glúteos|Máquina|abdução quadril
622|Panturrilha em pé|Panturrilhas|Máquina|gêmeos
590|Panturrilha sentada|Panturrilhas|Máquina|gêmeos
184|Levantamento terra|Posteriores|Barra|deadlift
46|Afundo com barra|Quadríceps|Barra|passada avanço
205|Afundo com halteres|Quadríceps|Halteres|passada avanço
12|Cadeira adutora|Adutores|Máquina|adução
366|Cadeira flexora|Posteriores|Máquina|flexão de joelho
1414|Agachamento hack|Quadríceps|Máquina|hack squat
257|Agachamento frontal|Quadríceps|Barra|front squat
630|Terra sumô|Glúteos|Barra|levantamento terra sumo
538|Supino inclinado com barra|Peito|Barra|peitoral
161|Pullover com halter|Costas|Halteres|pullover peito
475|Barra fixa|Costas|Peso corporal|pull up dorsal
380|Remada articulada|Costas|Máquina|dorsal
81|Remada unilateral|Costas|Halteres|serrote
83|Remada curvada|Costas|Barra|dorsal
1726|Pulldown com braços retos|Costas|Polia|pullover
222|Face pull|Ombros|Polia|deltoide posterior
256|Elevação frontal|Ombros|Halteres|deltoide anterior
1775|Crucifixo invertido|Ombros|Máquina|voador inverso
543|Desenvolvimento na máquina|Ombros|Máquina|shoulder press
687|Desenvolvimento militar|Ombros|Barra|overhead press
572|Encolhimento com halteres|Trapézio|Halteres|shrugs
82|Elevação lateral curvada|Ombros|Halteres|crucifixo inverso
1192|Rosca alternada|Bíceps|Halteres|curl
272|Rosca martelo|Bíceps|Halteres|hammer
465|Rosca Scott|Bíceps|Barra|scott
95|Rosca na polia|Bíceps|Polia|direta cabo
211|Tríceps francês|Tríceps|Halteres|extensão
655|Tríceps coice|Tríceps|Halteres|kickback
245|Tríceps testa com halteres|Tríceps|Halteres|extensão deitado
1513|Tríceps francês na polia|Tríceps|Polia|extensão
206|Passada com halteres|Glúteos|Halteres|afundo avanço
1928|Remada com triângulo|Costas|Polia|remada fechada
570|Encolhimento|Trapézio|Barra|shrugs
1593|Afundo no Smith|Glúteos|Máquina|passada
275|Rosca martelo na polia|Bíceps|Polia|corda
1922|Crucifixo sentado|Peito|Polia|crossover sentado
f0|Cadeira extensora|Quadríceps|Máquina|extensão joelho
f1|Prancha isométrica|Abdômen|Peso corporal|core abdominal plank|Core
f2|Flexão de braços|Peito|Peso corporal|apoio push up
f3|Abdominal tradicional|Abdômen|Peso corporal|crunch|Core
f4|Agachamento sem carga|Quadríceps|Peso corporal|squat
f5|Círculos com os braços|Ombros|Peso corporal|braços|Mobilidade
f6|Rotação de ombros|Ombros|Peso corporal|ombro|Mobilidade
f7|Mobilidade de tornozelo|Panturrilhas|Peso corporal|rotação|Mobilidade
f8|Mobilidade de quadril|Glúteos|Peso corporal|rotação|Mobilidade
f9|Gato e camelo|Costas|Peso corporal|coluna gato vaca|Mobilidade
f10|Caminhada com as mãos|Corpo inteiro|Peso corporal|inchworm|Mobilidade
f11|Círculos com os joelhos|Quadríceps|Peso corporal|joelho|Mobilidade
f12|Alongamento de posterior|Posteriores|Peso corporal|posterior coxa|Alongamento
f13|Alongamento de tríceps|Tríceps|Peso corporal|braço|Alongamento
f14|Alongamento de ombro|Ombros|Peso corporal|deltoide|Alongamento
f15|Torção da coluna|Costas|Peso corporal|lombar|Alongamento
f16|Alongamento de quadríceps|Quadríceps|Peso corporal|coxa|Alongamento
f17|Alongamento de panturrilha|Panturrilhas|Peso corporal|gêmeos|Alongamento
f18|Alongamento dorsal|Costas|Peso corporal|costas|Alongamento
f19|Alongamento global|Corpo inteiro|Peso corporal|quadril|Alongamento
f20|Inclinação lateral|Abdômen|Peso corporal|tronco|Alongamento
f21|Coice de glúteos|Glúteos|Peso corporal|quatro apoios
f23|Prancha lateral|Abdômen|Peso corporal|oblíquos|Core
f24|Escalador|Abdômen|Peso corporal|mountain climber|Cardio
f25|Giro russo|Abdômen|Peso corporal|russian twist|Core
f26|Bicicleta ergométrica|Corpo inteiro|Máquina|cardio|Cardio
f29|Flexão aberta|Peito|Peso corporal|pushup
92|Rosca simultânea com halteres|Bíceps|Halteres|rosca direta curl
349|Elevação lateral unilateral na polia|Ombros|Polia|lateral cabo
367|Flexora em pé unilateral|Posteriores|Máquina|leg curl em pe
374|Leg press com pés afastados|Quadríceps|Máquina|base aberta
375|Leg press no hack|Quadríceps|Máquina|hackenschmidt
448|Remada Pendlay|Costas|Barra|remada pendlay
477|Barra fixa assistida|Costas|Máquina|graviton pull up assistido
566|Desenvolvimento sentado com barra|Ombros|Barra|shoulder press
575|Encolhimento no Smith|Trapézio|Máquina|shrug barra guiada
584|Rosca Scott unilateral na máquina|Bíceps|Máquina|preacher curl
659|Tríceps francês em pé com corda|Tríceps|Polia|overhead corda
693|Remada alta com barra W|Ombros|Barra|upright row barra ez
802|Passada caminhando com barra|Glúteos|Barra|walking lunge avanço
803|Tríceps francês unilateral na polia|Tríceps|Polia|extensao acima cabeca
909|Nórdico reverso|Quadríceps|Peso corporal|reverse nordic
1138|Puxada no banco inclinado|Costas|Polia|puxada alta apoiada
1270|Crucifixo na polia baixa em pé|Peito|Polia|crossover baixo peitoral
1304|Remada Meadows|Costas|Barra|landmine unilateral
1480|Extensão de tríceps atrás da cabeça deitado|Tríceps|Barra|triceps testa barra w skullcrusher
1509|Tríceps coice na polia|Tríceps|Polia|kickback
1660|Supino inclinado na polia|Peito|Polia|cable press
1690|Crucifixo inclinado na polia|Peito|Polia|fly inclinado
1725|Remada sentada na máquina|Costas|Máquina|remada guiada
1731|Elevação frontal na polia|Ombros|Polia|cabo
1744|Elevação lateral na máquina|Ombros|Máquina|lateral guiada
1773|Supino inclinado na máquina|Peito|Máquina|articulado
1969|Tríceps unilateral na polia|Tríceps|Polia|pushdown
2623|Puxada na máquina articulada|Costas|Máquina|pulldown dorsal
2669|Remada curvada com halteres|Costas|Halteres|bilateral
w204009003|Polichinelo|Corpo inteiro|Peso corporal|jumping jacks aeróbico|Cardio
w63884842|Burpee sem salto|Corpo inteiro|Peso corporal|burpee clássico agachamento prancha|Funcional
w63884839|Burpee com salto|Corpo inteiro|Peso corporal|burpees salto flexão cross training|Cardio
w63884838|Sprawl|Corpo inteiro|Peso corporal|burpee sem flexão luta|Funcional
w162440159|Elevação de pernas na barra|Abdômen|Barra|hanging leg raises infra|Core
w162440157|Elevação de joelhos na barra|Abdômen|Barra|hanging knee raises infra|Core
w111464050|Afundo com kettlebells|Quadríceps|Kettlebell|passada avanço lunge kb
w64498937|Flexão com apoio em kettlebell|Peito|Kettlebell|flexão unilateral push up kb|Funcional
w63807725|Agachamento goblet com kettlebell|Quadríceps|Kettlebell|goblet squat taça kb
w63765020|Swing com kettlebell|Glúteos|Kettlebell|balanço kb swing russo|Funcional
w64498911|Caminhada unilateral com kettlebell|Corpo inteiro|Kettlebell|suitcase carry farmer walk kb|Funcional
w63807731|Afundo com rotação e kettlebell|Corpo inteiro|Kettlebell|passada lunge twist kb|Funcional
w64498922|Agachamento com kettlebells nos ombros|Quadríceps|Kettlebell|front squat rack kb
w63807743|Moinho com kettlebell|Abdômen|Kettlebell|windmill obliquos kb|Core
w60642869-25|Flexão na parede|Peito|Peso corporal|apoio de frente wall push up
w60642869-52|Flexão com joelhos no chão|Peito|Peso corporal|flexao ajoelhada knee push up
w60642712-10|Elevação de panturrilhas no solo|Panturrilhas|Peso corporal|calf raise gemeos em pe sem carga
w60642712-42|Elevação de panturrilhas no degrau|Panturrilhas|Caixa|calf raise step escada gemeos
w60642958-24|Meio agachamento|Quadríceps|Peso corporal|half squat curto
w60642958-69|Agachamento com apoio na parede|Quadríceps|Peso corporal|wall squat costas
w60642751-13|Extensão alternada de braço e perna no solo|Costas|Peso corporal|lombar diagonal em decubito ventral|Core
w60642751-37|Extensão lombar com braços e pernas elevados|Costas|Peso corporal|lombar bilateral em decubito ventral|Core
w60642672-12|Abdominal na máquina com apoio nos antebraços|Abdômen|Máquina|flexão de tronco crunch|Core
w82334440-38|Salto com troca de base e toque no solo|Quadríceps|Peso corporal|salto alternado squat jump|Pliometria
f30|Elíptico|Corpo inteiro|Máquina|transport cardio aeróbico|Cardio
f31|Remo ergométrico|Corpo inteiro|Máquina|remo indoor ergometro rowing rower|Cardio
f32|Caminhada na esteira|Corpo inteiro|Máquina|walking esteira caminhada|Cardio
f33|Corrida na esteira|Corpo inteiro|Máquina|running correr esteira|Cardio
f34|Bicicleta horizontal|Corpo inteiro|Máquina|bike reclinada cardio|Cardio
f35|Escada ergométrica|Corpo inteiro|Máquina|simulador de escada stairmaster|Cardio
f36|Skipping alto|Corpo inteiro|Peso corporal|joelhos altos corrida estacionaria high knees|Cardio
f37|Passada carioca|Corpo inteiro|Peso corporal|deslocamento lateral cruzado agilidade|Cardio
f38|Empurrar trenó|Corpo inteiro|Trenó|sled push prowler sprint|Funcional|video
f39|Salto do sapo|Quadríceps|Peso corporal|frog jumps saltos|Pliometria
f40|Salto na caixa|Quadríceps|Caixa|box jump salto frontal|Pliometria|video
f41|Salto lateral na caixa|Quadríceps|Caixa|box jump lateral|Pliometria
f42|Salto com joelhos ao peito|Quadríceps|Peso corporal|tuck jump|Pliometria
f43|Salto do patinador|Glúteos|Peso corporal|skater lateral bound|Pliometria
f44|Flexão explosiva|Peito|Peso corporal|flexao pliometrica plyo push up|Pliometria
f45|Agachamento com salto|Quadríceps|Peso corporal|jump squat agacho pliometrico|Pliometria
f46|Salto horizontal|Quadríceps|Peso corporal|salto em distancia parado broad jump|Pliometria
f47|Afundo com salto|Quadríceps|Peso corporal|lunge alternado split jump|Pliometria
f48|Salto estrela|Corpo inteiro|Peso corporal|star jump|Pliometria
f49|Arremesso de bola ao chão|Corpo inteiro|Bola medicinal|slam ball medicine ball|Funcional|video
f50|Passe de peito com bola|Peito|Bola medicinal|medicine ball chest pass|Pliometria
f51|Rotação em dupla com bola|Abdômen|Bola medicinal|core obliquos medicine ball|Funcional
f52|Caminhada do fazendeiro com barras|Corpo inteiro|Barra|farmer walk farmer carry pegada|Funcional
f53|Subida com elevação do joelho|Glúteos|Caixa|step up joelhada|Funcional
f54|Deslocamento aranha|Corpo inteiro|Peso corporal|spider crawl rastejar|Funcional
f55|Flexão com rotação lateral|Corpo inteiro|Peso corporal|flexao com prancha lateral t push up|Funcional
f56|Passada sem carga|Quadríceps|Peso corporal|afundo andando avanço walking lunge|Funcional
f57|Remada em suspensão|Costas|Fita de suspensão|trx remada invertida|Funcional|video
f58|Agachamento dividido em suspensão|Quadríceps|Fita de suspensão|trx afundo|Funcional
f59|Abdominal invertido em suspensão|Abdômen|Fita de suspensão|trx joelho core|Core
f60|Abdominal bicicleta|Abdômen|Peso corporal|bike abdominal obliquo bicycle crunch|Core
f61|Toque alternado nos calcanhares|Abdômen|Peso corporal|abdominal obliquo heel tap|Core
f62|Inseto morto|Abdômen|Peso corporal|dead bug deadbug estabilidade lombar|Core
f63|Abdominal cruzado|Abdômen|Peso corporal|obliquo crunch cruzado|Core
f64|Tesoura vertical|Abdômen|Peso corporal|batimento de pernas flutter kicks|Core
f65|Abdominal canivete|Abdômen|Peso corporal|v up jackknife abdominal remador|Core
f66|Abdominal reverso|Abdômen|Peso corporal|infra reverse crunch elevacao quadril|Core
f67|Canivete lateral|Abdômen|Peso corporal|obliquo side jackknife|Core
f68|Abdominal com recolhimento de pernas|Abdômen|Peso corporal|infra leg pull in|Core
f69|Abdominal com pernas flexionadas|Abdômen|Peso corporal|tuck crunch|Core
f70|Pallof press|Abdômen|Polia|antirrotacao anti rotacao estabilidade|Core
f71|Lenhador na polia|Abdômen|Polia|rotacao wood chop obliquos|Core
f72|Abdominal na polia alta|Abdômen|Polia|abdominal ajoelhado cabo crunch|Core
f73|Giro russo na polia com bola suíça|Abdômen|Polia|obliquos russian twist|Core
f74|Abdominal na máquina|Abdômen|Máquina|crunch maquina abdominal|Core
f75|Abdominal com pernas na bola|Abdômen|Bola suíça|fitball crunch|Core
f76|Abdominal sobre a bola suíça|Abdômen|Bola suíça|fitball crunch|Core|video
f77|Flexão de quadril na bola suíça|Abdômen|Bola suíça|fitball abdominal prancha|Core
f78|Flexão de joelhos na bola suíça|Posteriores|Bola suíça|fitball flexora
f79|Ponte na bola suíça|Glúteos|Bola suíça|fitball elevacao de quadril
f80|Flexão com pés na bola suíça|Peito|Bola suíça|fitball push up
f81|Ponte unilateral|Glúteos|Peso corporal|elevação pelvica unilateral no solo
f82|Ponte de glúteos no solo|Glúteos|Peso corporal|elevação pelvica glute bridge
f83|Abertura com elástico|Ombros|Elástico|band pull apart deltoide posterior
f84|Adução de quadril com elástico|Adutores|Elástico|adutora faixa band
f85|Rotação externa com elástico|Ombros|Elástico|manguito rotador faixa band|Mobilidade|video
f86|Rotação interna com elástico|Ombros|Elástico|manguito rotador faixa band|Mobilidade
f87|Extensão de quadril com elástico|Glúteos|Elástico|coice band
f88|Flexão de quadril com elástico|Quadríceps|Elástico|iliopsoas band
f89|Caminhada com miniband|Glúteos|Elástico|monster walk miniband mini band abdução|Funcional
f90|Desenvolvimento com elástico|Ombros|Elástico|shoulder press band
f91|Agachamento com barra e elástico|Quadríceps|Elástico|squat band
f92|Elevação lateral com elástico|Ombros|Elástico|lateral raise band
f93|Supino com barra e elástico|Peito|Elástico|bench press band
f94|Bom dia com elástico|Posteriores|Elástico|good morning band
f95|Flexão de joelho sentada com elástico|Posteriores|Elástico|flexora sentada band
f96|Panturrilha com elástico|Panturrilhas|Elástico|gemeos sentado band
f97|Liberação de panturrilha|Panturrilhas|Rolo|automassagem foam roller|Liberação|video
f98|Liberação de posterior|Posteriores|Rolo|automassagem foam roller|Liberação
f99|Liberação de quadríceps|Quadríceps|Rolo|automassagem foam roller|Liberação
f100|Liberação de glúteos|Glúteos|Rolo|piriforme automassagem foam roller|Liberação
f101|Liberação dorsal|Costas|Rolo|automassagem foam roller|Liberação
f102|Liberação da região escapular|Costas|Rolo|romboides foam roller|Liberação
f103|Mobilidade dinâmica de costas|Costas|Peso corporal|coluna toracica|Mobilidade
f104|Abertura dinâmica de peito|Peito|Peso corporal|peitoral bracos|Mobilidade
f105|Círculos com os cotovelos|Ombros|Peso corporal|mobilidade de bracos|Mobilidade
f106|Balanço frontal de perna|Posteriores|Peso corporal|flexao dinamica quadril|Mobilidade
f107|Círculos com os punhos|Antebraços|Peso corporal|mobilidade punho rotacao|Mobilidade
f108|Rotação do tronco em pé com bola|Abdômen|Bola suíça|mobilidade toracica|Mobilidade
f109|Círculos de quadril em quatro apoios|Glúteos|Peso corporal|mobilidade quadril|Mobilidade
f110|Alongamento do flexor de quadril|Quadríceps|Peso corporal|ajoelhado iliopsoas|Alongamento
f111|Postura da criança|Costas|Peso corporal|balasana lombar|Alongamento
f112|Alongamento de peitoral|Peito|Peso corporal|ombros peitoral|Alongamento
f113|Joelhos ao peito|Costas|Peso corporal|lombar alongar|Alongamento
f114|Alongamento de antebraços|Antebraços|Peso corporal|punho antebraco|Alongamento
f115|Alongamento de bíceps|Bíceps|Peso corporal|biceps braco|Alongamento
f116|Alongamento assistido de glúteo|Glúteos|Peso corporal|piriforme gluteos|Alongamento
f117|Alongamento de adutores|Adutores|Peso corporal|virilha adutor|Alongamento
f118|Alongamento de sóleo|Panturrilhas|Peso corporal|aquiles panturrilha|Alongamento
f119|Remada unilateral com kettlebell|Costas|Kettlebell|row kb
f120|Terra unilateral com kettlebell|Posteriores|Kettlebell|stiff kb
f121|Oito com kettlebell|Corpo inteiro|Kettlebell|figure 8 kb|Funcional
f122|Thruster com kettlebell|Corpo inteiro|Kettlebell|agachamento desenvolvimento kb|Funcional
f123|Desenvolvimento sentado com kettlebell|Ombros|Kettlebell|press kb
f124|Agachamento com halteres|Quadríceps|Halteres|agacho squat dumbbell
f125|Afundo reverso com halteres|Glúteos|Halteres|passada reversa recuo
f126|Subida no banco com halteres|Quadríceps|Halteres|step up caixa
f127|Agachamento sumô com halter|Glúteos|Halteres|plie squat adutores
f128|Cadeira extensora unilateral|Quadríceps|Máquina|extensão unilateral joelho
f129|Panturrilha no leg press|Panturrilhas|Máquina|gemeos leg
f130|Coice na polia|Glúteos|Polia|gluteo cabo kickback
f131|Rosca concentrada|Bíceps|Halteres|curl concentrado
f132|Desenvolvimento Arnold|Ombros|Halteres|arnold press
f133|Rosca Zottman|Bíceps|Halteres|curl antebraco
f134|Rosca inversa com barra|Antebraços|Barra|rosca invertida biceps
f135|Flexão de punho na polia|Antebraços|Polia|rosca punho antebraco
f136|Extensão de punho com halteres|Antebraços|Halteres|rosca punho reversa antebraco
f137|Remada com halteres no banco inclinado|Costas|Halteres|remada apoiada
f138|Crucifixo inclinado com halteres|Peito|Halteres|fly inclinado
f139|Supino no chão com halteres|Peito|Halteres|floor press solo
f140|Supino fechado|Tríceps|Barra|pegada fechada bench press
f141|Remada invertida|Costas|Barra|australiana peso corporal
f142|Barra fixa supinada|Costas|Barra|chin up biceps peso corporal
f143|Retração escapular na barra|Costas|Barra|barra fixa escapular|Mobilidade
f144|Flexão inclinada|Peito|Banco|apoio elevado push up
f145|Flexão declinada|Peito|Banco|pes elevados push up
f146|Flexão fechada|Tríceps|Peso corporal|flexao diamante push up triceps
f147|Tríceps no banco|Tríceps|Banco|mergulho no banco dips
f148|Pular corda|Corpo inteiro|Corda|jump rope cardio|Cardio|video
w121600435-0|Alcance de serrátil deitado no rolo|Ombros|Rolo|serratus punch escapula|Mobilidade
w74139627-111|Mobilidade de quadril com joelho elevado|Glúteos|Peso corporal|quatro apoios abertura hip|Mobilidade
w74139627-209|Mobilidade na postura do pombo|Glúteos|Peso corporal|pombo giro quadril|Mobilidade
w74139627-294|Alongamento de quadríceps na postura do pombo|Quadríceps|Peso corporal|pombo flexores coxa|Alongamento
w74139627-358|Avanço dinâmico com apoio das mãos|Quadríceps|Peso corporal|mobilidade afundo quadril|Mobilidade
w74139627-415|Afundo com rotação torácica|Corpo inteiro|Peso corporal|avanço mobilidade torax|Mobilidade
w74139627-624|Alongamento em afundo com joelho suspenso|Quadríceps|Peso corporal|passada quadril flexores|Alongamento
w64498912-12|Caminhada com kettlebell acima da cabeça|Corpo inteiro|Kettlebell|overhead carry kb|Funcional
w64498917-19|Supino unilateral no solo com kettlebell|Peito|Kettlebell|floor press kb
w64498930-20|Remada com kettlebell a partir do solo|Costas|Kettlebell|dead row kb
pm001|Subida alternada no banco|Quadríceps|Banco|subir degrau alternado step up cardio|Cardio|video
pm002|Marcha estacionária com balanço de braços|Corpo inteiro|Peso corporal|marcha no lugar caminhar parado|Cardio|video
pm003|Troca de quadril 90/90 sentada|Glúteos|Peso corporal|rotação quadril sentado noventa noventa 90 90|Mobilidade|video
pm004|Alongamento de glúteo em quatro deitado|Glúteos|Peso corporal|figura quatro piriforme glúteo deitado|Alongamento|video
pm015|Marcha sentada com elevação de braços|Corpo inteiro|Peso corporal|marcha na cadeira braços alternados sentado|Cardio|fotos`
export const catalog: Exercise[] = source
  .trim()
  .split('\n')
  .map((line) => {
    const [id, name, muscle, equipment, aliases, kind = 'Força', format] = line.split('|')
    // Only the legacy library inferred media from the ID. Never replace assets used in snapshots.
    const pair = format ? format === 'fotos' : id.startsWith('f')
    const path = '/media/' + id + (format ? '-v1' : '')
    return {
      id,
      name,
      muscle,
      equipment,
      aliases,
      kind,
      image: path + '.webp',
      ...(format ? { illustrated: true } : {}),
      ...(pair ? { video: '', secondImage: path + '-2.webp' } : { video: path + '.mp4' }),
    }
  })
export const categories = [...new Set(catalog.map((e) => e.kind))]
