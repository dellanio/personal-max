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
f0|Cadeira extensora|Quadríceps|Máquina|extensão joelho|Força|video
f1|Prancha isométrica|Abdômen|Peso corporal|core abdominal plank|Core|video
f2|Flexão de braços|Peito|Peso corporal|apoio push up|Força|video
f3|Abdominal tradicional|Abdômen|Peso corporal|crunch|Core|video
f4|Agachamento sem carga|Quadríceps|Peso corporal|squat|Força|video
f5|Círculos com os braços|Ombros|Peso corporal|braços|Mobilidade|video
f6|Rotação de ombros|Ombros|Peso corporal|ombro|Mobilidade
f7|Mobilidade de tornozelo|Panturrilhas|Peso corporal|rotação|Mobilidade|video
f8|Mobilidade de quadril|Glúteos|Peso corporal|rotação|Mobilidade
f9|Gato e camelo|Costas|Peso corporal|coluna gato vaca|Mobilidade|video
f10|Caminhada com as mãos|Corpo inteiro|Peso corporal|inchworm|Mobilidade
f11|Círculos com os joelhos|Quadríceps|Peso corporal|joelho|Mobilidade
f12|Alongamento de posterior|Posteriores|Peso corporal|posterior coxa|Alongamento|video
f13|Alongamento de tríceps|Tríceps|Peso corporal|braço|Alongamento|video
f14|Alongamento de ombro|Ombros|Peso corporal|deltoide|Alongamento|video
f15|Torção da coluna|Costas|Peso corporal|lombar|Alongamento
f16|Alongamento de quadríceps|Quadríceps|Peso corporal|coxa|Alongamento|video
f17|Alongamento de panturrilha|Panturrilhas|Peso corporal|gêmeos|Alongamento
f18|Alongamento dorsal|Costas|Peso corporal|costas|Alongamento
f19|Alongamento global|Corpo inteiro|Peso corporal|quadril|Alongamento
f20|Inclinação lateral|Abdômen|Peso corporal|tronco|Alongamento
f21|Coice de glúteos|Glúteos|Peso corporal|quatro apoios
f23|Prancha lateral|Abdômen|Peso corporal|oblíquos|Core|video
f24|Escalador|Abdômen|Peso corporal|mountain climber|Cardio|video
f25|Giro russo|Abdômen|Peso corporal|russian twist|Core|video
f26|Bicicleta ergométrica|Corpo inteiro|Máquina|cardio|Cardio|video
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
f30|Elíptico|Corpo inteiro|Máquina|transport cardio aeróbico|Cardio|video
f31|Remo ergométrico|Corpo inteiro|Máquina|remo indoor ergometro rowing rower|Cardio|video
f32|Caminhada na esteira|Corpo inteiro|Máquina|walking esteira caminhada|Cardio|video
f33|Corrida na esteira|Corpo inteiro|Máquina|running correr esteira|Cardio|video
f34|Bicicleta horizontal|Corpo inteiro|Máquina|bike reclinada cardio|Cardio
f35|Escada ergométrica|Corpo inteiro|Máquina|simulador de escada stairmaster|Cardio|video
f36|Skipping alto|Corpo inteiro|Peso corporal|joelhos altos corrida estacionaria high knees|Cardio|video
f37|Passada carioca|Corpo inteiro|Peso corporal|deslocamento lateral cruzado agilidade|Cardio
f38|Empurrar trenó|Corpo inteiro|Trenó|sled push prowler sprint|Funcional|video
f39|Salto do sapo|Quadríceps|Peso corporal|frog jumps saltos|Pliometria
f40|Salto na caixa|Quadríceps|Caixa|box jump salto frontal|Pliometria|video
f41|Salto lateral na caixa|Quadríceps|Caixa|box jump lateral|Pliometria
f42|Salto com joelhos ao peito|Quadríceps|Peso corporal|tuck jump|Pliometria
f43|Salto do patinador|Glúteos|Peso corporal|skater lateral bound|Pliometria|video
f44|Flexão explosiva|Peito|Peso corporal|flexao pliometrica plyo push up|Pliometria|video
f45|Agachamento com salto|Quadríceps|Peso corporal|jump squat agacho pliometrico|Pliometria|video
f46|Salto horizontal|Quadríceps|Peso corporal|salto em distancia parado broad jump|Pliometria|video
f47|Afundo com salto|Quadríceps|Peso corporal|lunge alternado split jump|Pliometria|video
f48|Salto estrela|Corpo inteiro|Peso corporal|star jump|Pliometria
f49|Arremesso de bola ao chão|Corpo inteiro|Bola medicinal|slam ball medicine ball|Funcional|video
f50|Passe de peito com bola|Peito|Bola medicinal|medicine ball chest pass|Pliometria|video
f51|Rotação em dupla com bola|Abdômen|Bola medicinal|core obliquos medicine ball|Funcional
f52|Caminhada do fazendeiro com barras|Corpo inteiro|Barra|farmer walk farmer carry pegada|Funcional
f53|Subida com elevação do joelho|Glúteos|Caixa|step up joelhada|Funcional|video
f54|Deslocamento aranha|Corpo inteiro|Peso corporal|spider crawl rastejar|Funcional|video
f55|Flexão com rotação lateral|Corpo inteiro|Peso corporal|flexao com prancha lateral t push up|Funcional
f56|Passada sem carga|Quadríceps|Peso corporal|afundo andando avanço walking lunge|Funcional|video
f57|Remada em suspensão|Costas|Fita de suspensão|trx remada invertida|Funcional|video
f58|Agachamento dividido em suspensão|Quadríceps|Fita de suspensão|trx afundo|Funcional|video
f59|Abdominal invertido em suspensão|Abdômen|Fita de suspensão|trx joelho core|Core|video
f60|Abdominal bicicleta|Abdômen|Peso corporal|bike abdominal obliquo bicycle crunch|Core|video
f61|Toque alternado nos calcanhares|Abdômen|Peso corporal|abdominal obliquo heel tap|Core
f62|Inseto morto|Abdômen|Peso corporal|dead bug deadbug estabilidade lombar|Core
f63|Abdominal cruzado|Abdômen|Peso corporal|obliquo crunch cruzado|Core
f64|Tesoura vertical|Abdômen|Peso corporal|batimento de pernas flutter kicks|Core
f65|Abdominal canivete|Abdômen|Peso corporal|v up jackknife abdominal remador|Core
f66|Abdominal reverso|Abdômen|Peso corporal|infra reverse crunch elevacao quadril|Core|video
f67|Canivete lateral|Abdômen|Peso corporal|obliquo side jackknife|Core
f68|Abdominal com recolhimento de pernas|Abdômen|Peso corporal|infra leg pull in|Core
f69|Abdominal com pernas flexionadas|Abdômen|Peso corporal|tuck crunch|Core
f70|Pallof press|Abdômen|Polia|antirrotacao anti rotacao estabilidade|Core|video
f71|Lenhador na polia|Abdômen|Polia|rotacao wood chop obliquos|Core|video
f72|Abdominal na polia alta|Abdômen|Polia|abdominal ajoelhado cabo crunch|Core|video
f73|Giro russo na polia com bola suíça|Abdômen|Polia|obliquos russian twist|Core
f74|Abdominal na máquina|Abdômen|Máquina|crunch maquina abdominal|Core
f75|Abdominal com pernas na bola|Abdômen|Bola suíça|fitball crunch|Core
f76|Abdominal sobre a bola suíça|Abdômen|Bola suíça|fitball crunch|Core|video
f77|Flexão de quadril na bola suíça|Abdômen|Bola suíça|fitball abdominal prancha|Core|video
f78|Flexão de joelhos na bola suíça|Posteriores|Bola suíça|fitball flexora
f79|Ponte na bola suíça|Glúteos|Bola suíça|fitball elevacao de quadril
f80|Flexão com pés na bola suíça|Peito|Bola suíça|fitball push up
f81|Ponte unilateral|Glúteos|Peso corporal|elevação pelvica unilateral no solo
f82|Ponte de glúteos no solo|Glúteos|Peso corporal|elevação pelvica glute bridge
f83|Abertura com elástico|Ombros|Elástico|band pull apart deltoide posterior
f84|Adução de quadril com elástico|Adutores|Elástico|adutora faixa band
f85|Rotação externa com elástico|Ombros|Elástico|manguito rotador faixa band|Mobilidade|video
f86|Rotação interna com elástico|Ombros|Elástico|manguito rotador faixa band|Mobilidade|video
f87|Extensão de quadril com elástico|Glúteos|Elástico|coice band
f88|Flexão de quadril com elástico|Quadríceps|Elástico|iliopsoas band
f89|Caminhada com miniband|Glúteos|Elástico|monster walk miniband mini band abdução|Funcional|video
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
f100|Liberação de glúteos|Glúteos|Rolo|piriforme automassagem foam roller|Liberação|video
f101|Liberação dorsal|Costas|Rolo|automassagem foam roller|Liberação|video
f102|Liberação da região escapular|Costas|Rolo|romboides foam roller|Liberação
f103|Mobilidade dinâmica de costas|Costas|Peso corporal|coluna toracica|Mobilidade
f104|Abertura dinâmica de peito|Peito|Peso corporal|peitoral bracos|Mobilidade|video
f105|Círculos com os cotovelos|Ombros|Peso corporal|mobilidade de bracos|Mobilidade
f106|Balanço frontal de perna|Posteriores|Peso corporal|flexao dinamica quadril|Mobilidade|video
f107|Círculos com os punhos|Antebraços|Peso corporal|mobilidade punho rotacao|Mobilidade
f108|Rotação do tronco em pé com bola|Abdômen|Bola suíça|mobilidade toracica|Mobilidade
f109|Círculos de quadril em quatro apoios|Glúteos|Peso corporal|mobilidade quadril|Mobilidade|video
f110|Alongamento do flexor de quadril|Quadríceps|Peso corporal|ajoelhado iliopsoas|Alongamento|video
f111|Postura da criança|Costas|Peso corporal|balasana lombar|Alongamento|video
f112|Alongamento de peitoral|Peito|Peso corporal|ombros peitoral|Alongamento|video
f113|Joelhos ao peito|Costas|Peso corporal|lombar alongar|Alongamento
f114|Alongamento de antebraços|Antebraços|Peso corporal|punho antebraco|Alongamento
f115|Alongamento de bíceps|Bíceps|Peso corporal|biceps braco|Alongamento
f116|Alongamento assistido de glúteo|Glúteos|Peso corporal|piriforme gluteos|Alongamento
f117|Alongamento de adutores|Adutores|Peso corporal|virilha adutor|Alongamento|video
f118|Alongamento de sóleo|Panturrilhas|Peso corporal|aquiles panturrilha|Alongamento
f119|Remada unilateral com kettlebell|Costas|Kettlebell|row kb
f120|Terra unilateral com kettlebell|Posteriores|Kettlebell|stiff kb
f121|Oito com kettlebell|Corpo inteiro|Kettlebell|figure 8 kb|Funcional
f122|Thruster com kettlebell|Corpo inteiro|Kettlebell|agachamento desenvolvimento kb|Funcional|video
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
f143|Retração escapular na barra|Costas|Barra|barra fixa escapular|Mobilidade|video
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
pm005|Polichinelo sem salto|Corpo inteiro|Peso corporal|polichinelo alternado sem impacto abre e fecha step jack|Cardio|video
pm006|Passo lateral com toque do pé|Glúteos|Peso corporal|passo toque lateral step touch dança|Cardio|video
pm007|Corrida estacionária com calcanhares aos glúteos|Posteriores|Peso corporal|corrida parada calcanhar atrás butt kicks|Cardio|video
pm008|Boxe sombra com deslocamento frontal|Corpo inteiro|Peso corporal|socos no ar avançando jab direto boxe sem saco|Cardio|video
pm009|Escalador cruzado|Abdômen|Peso corporal|escalada diagonal prancha joelho cotovelo oposto mountain climber cruzado|Cardio|video
pm010|Deslocamento lateral com toque no chão|Corpo inteiro|Peso corporal|passada lateral toca solo patinador sem salto|Cardio|video
pm011|Salto de corda com pés alternados|Panturrilhas|Corda|pular corda corrida alternando pernas passo alternado|Cardio|video
pm012|Salto de corda com balanço lateral|Corpo inteiro|Corda|pular corda giro ao lado balanço lateral side swing|Cardio|video
pm013|Agachamento com alcance acima da cabeça|Corpo inteiro|Peso corporal|agachar e alcançar o alto extensão braços agachamento dinâmico|Cardio|video
pm014|Corrida de ida e volta entre marcas|Corpo inteiro|Peso corporal|corrida vaivém tiros curtos entre cones shuttle run|Cardio|video
pm015|Marcha sentada com elevação de braços|Corpo inteiro|Peso corporal|marcha na cadeira braços alternados sentado|Cardio|fotos
pm016|Passo em V à frente e atrás|Quadríceps|Peso corporal|passo vê abre à frente fecha atrás v step|Cardio|fotos
pm017|Toque alternado dos pés em degrau baixo|Panturrilhas|Peso corporal|toques na plataforma ponta do pé step tap|Cardio|fotos
pm018|Caminhada lateral com elevação de joelho|Glúteos|Peso corporal|passo de lado com joelho alto marcha lateral com joelhada|Cardio|fotos
pm019|Rotação torácica em livro aberto|Costas|Peso corporal|livro aberto de lado rotação coluna torácica open book|Mobilidade|video
pm020|Passagem do braço sob o tronco em quatro apoios|Costas|Peso corporal|enfiar a agulha rotação de coluna em quatro apoios|Mobilidade|video
pm021|Dorsiflexão de tornozelo com joelho na parede|Panturrilhas|Peso corporal|joelho ao muro teste de dorsiflexão tornozelo meio ajoelhado|Mobilidade|video
pm022|Balanço lateral de perna com apoio|Glúteos|Peso corporal|balanço de perna de um lado ao outro pêndulo lateral de quadril|Mobilidade|video
pm023|Deslizamento dos braços na parede|Ombros|Peso corporal|anjo na parede deslizar cotovelos costas apoiadas wall angel|Mobilidade|video
pm024|Rotação controlada do ombro em quatro apoios|Ombros|Peso corporal|círculo articular de ombro em quadrupedia rotação controlada CAR|Mobilidade|video
pm025|Agachamento profundo com alcance alternado|Costas|Peso corporal|agachamento baixo com rotação torácica e abertura de braço|Mobilidade|video
pm026|Extensão torácica sobre rolo|Costas|Rolo|extensão de coluna dorsal no rolo de espuma foam roller|Mobilidade|video
pm027|Passagem de elástico por cima da cabeça|Ombros|Elástico|passagem de faixa frente atrás mobilidade escapular pass through|Mobilidade|video
pm028|Deslizamento de braços com miniband na parede|Ombros|Elástico|deslize na parede com faixa nos punhos wall slide com elástico|Mobilidade|video
pm029|Rotação torácica com cotovelos no banco|Costas|Banco|rotação dorsal ajoelhado com cotovelos apoiados no banco|Mobilidade|video
pm030|Flexão e extensão dos punhos em quatro apoios|Antebraços|Peso corporal|balanço de punhos no solo mobilidade de mãos em quadrupedia|Mobilidade|video
pm031|Círculos de tornozelo sentado|Panturrilhas|Peso corporal|rotação de pé sentado circundução tornozelo no chão|Mobilidade|video
pm032|Elevação alternada dos dedos dos pés|Pés|Peso corporal|levantar artelhos de um pé por vez mobilidade dos dedos|Mobilidade|fotos
pm033|Transição de quatro apoios para apoio em V|Corpo inteiro|Peso corporal|quadrupedia para cachorro olhando para baixo cão em V invertido|Mobilidade|fotos
pm034|Recuo de quadril com uma perna estendida ao lado|Adutores|Peso corporal|balanço para trás adutor em quatro apoios rock back lateral|Mobilidade|fotos
pm035|Flexão e extensão dos dedos das mãos|Antebraços|Peso corporal|abrir e fechar mãos mobilidade dos dedos e punhos|Mobilidade|fotos
pm036|Subida lateral no banco|Quadríceps|Banco|subir degrau de lado step up lateral|Funcional|video
pm037|Sentar e levantar com apoio de um pé|Quadríceps|Banco|levantar da cadeira em uma perna senta levanta unilateral|Funcional|video
pm038|Passada para trás com apoio das mãos no banco|Glúteos|Banco|afundo reverso assistido banco mãos apoiadas passada atrás|Funcional|video
pm039|Caminhada do urso|Corpo inteiro|Peso corporal|engatinhar para frente quatro apoios sem joelhos bear crawl|Funcional|video
pm040|Caminhada de caranguejo|Corpo inteiro|Peso corporal|deslocamento em quatro apoios invertido marcha caranguejo crab walk|Funcional|video
pm041|Passagem do chão para a posição em pé sem salto|Corpo inteiro|Peso corporal|levantar do solo ajoelhado para em pé sem pulo|Funcional|video
pm042|Caminhada lateral do urso|Corpo inteiro|Peso corporal|engatinhar de lado urso lateral quadrupedia lateral|Funcional|video
pm043|Deslocamento diagonal com miniband|Glúteos|Elástico|passo diagonal faixa nas coxas caminhada monstro monster walk|Funcional|video
pm044|Marcha lateral com faixa na cintura|Glúteos|Elástico|passo lateral resistido faixa elástica presa à cintura|Funcional|video
pm045|Avanço com pressão de elástico à frente|Corpo inteiro|Elástico|passada para frente com supino elástico afundo e empurrar|Funcional|video
pm046|Agachamento assistido em suspensão|Quadríceps|Fita de suspensão|agachar com fitas trx agachamento com apoio|Funcional|video
pm047|Afundo reverso em suspensão|Glúteos|Fita de suspensão|passada atrás trx afundo para trás com fitas|Funcional|video
pm048|Flexão de braços em suspensão|Peito|Fita de suspensão|flexão nas alças trx peito suspenso chest press|Funcional|video
pm049|Levantamento turco com kettlebell|Corpo inteiro|Kettlebell|levantada turca peso russo turkish get up TGU|Funcional|video
pm050|Swing unilateral com kettlebell|Glúteos|Kettlebell|balanço de kettlebell com uma mão swing de um braço|Funcional|video
pm051|Puxada alta com kettlebell em duas mãos|Corpo inteiro|Kettlebell|puxada ao peito peso russo high pull bilateral|Funcional|video
pm052|Transporte de halteres apoiados sobre os ombros|Corpo inteiro|Halteres|caminhada com halteres no ombro transporte frontal front rack carry|Funcional|fotos
pm053|Marcha no lugar com um halter ao lado|Abdômen|Halteres|marcha unilateral mala com halter suitcase march|Funcional|fotos
pm054|Marcha com kettlebell em posição de taça|Abdômen|Kettlebell|marcha frontal em taça com peso russo goblet march|Funcional|fotos
pm055|Alongamento de adutores em borboleta|Adutores|Peso corporal|borboleta sentado solas juntas virilha|Alongamento|video
pm056|Alongamento de peitoral com antebraço no batente|Peito|Peso corporal|peitoral na porta cotovelo dobrado alongar peito unilateral|Alongamento|video
pm057|Alongamento lateral na postura da criança|Costas|Peso corporal|postura da criança com mãos de lado alongar dorsal lateral|Alongamento|video
pm058|Alongamento de adutores no afundo lateral|Adutores|Peso corporal|alongar virilha em pé abertura lateral flexão de uma perna|Alongamento|video
pm059|Alongamento de isquiotibiais deitado com faixa|Posteriores|Elástico|posterior de coxa deitado com elástico perna elevada|Alongamento|video
pm060|Alongamento de flexores do punho com palma para cima|Antebraços|Peso corporal|alongar face interna antebraço estender punho palma para cima|Alongamento|fotos
pm061|Alongamento de extensores do punho com palma para baixo|Antebraços|Peso corporal|alongar dorso do antebraço flexionar punho palma para baixo|Alongamento|fotos
pm062|Alongamento de trapézio superior sentado|Trapézio|Peso corporal|inclinação de pescoço sentado alongar trapézio cervical|Alongamento|fotos
pm063|Alongamento de glúteos com pernas cruzadas sentado|Glúteos|Peso corporal|alongar bumbum sentado no chão pernas cruzadas|Alongamento|fotos
pm064|Alongamento dorsal com mãos na parede|Costas|Peso corporal|alongar grande dorsal em pé mãos apoiadas na parede|Alongamento|fotos
pm065|Alongamento de tibial anterior em pé|Panturrilhas|Peso corporal|alongar frente da canela peito do pé em pé|Alongamento|fotos
pm066|Saltitos verticais de tornozelo|Panturrilhas|Peso corporal|pulos curtos tornozelo em dois pés pogo jumps|Pliometria|video
pm067|Saltos laterais sobre uma linha|Panturrilhas|Peso corporal|pular linha de um lado ao outro saltitos laterais|Pliometria|video
pm068|Saltos para frente e para trás sobre uma linha|Panturrilhas|Peso corporal|saltos anteroposteriores cruzando linha no chão|Pliometria|video
pm069|Salto vertical com balanço de braços|Quadríceps|Peso corporal|salto para cima com contramovimento impulso de braços|Pliometria|video
pm070|Salto horizontal com aterrissagem unilateral|Glúteos|Peso corporal|salto em distância dois pés para um pouso unilateral|Pliometria|video
pm071|Salto lateral com estabilização em um pé|Glúteos|Peso corporal|salto de lado com freio em uma perna estabilização lateral|Pliometria|video
pm072|Salto vertical partindo de pausa no agachamento|Quadríceps|Peso corporal|salto agachado com pausa salto sem contramovimento squat jump|Pliometria|video
pm073|Queda da caixa baixa com estabilização|Quadríceps|Caixa|descer da caixa baixa aterrissagem parada drop landing|Pliometria|fotos
pm074|Prancha alta com toque nos ombros|Abdômen|Peso corporal|prancha alta mão no ombro oposto shoulder tap|Core|video
pm075|Prancha lateral com elevação de quadril|Abdômen|Peso corporal|ponte lateral sobe e desce prancha lateral dinâmica hip dips|Core|video
pm076|Prancha de urso com joelhos suspensos|Abdômen|Peso corporal|quadrupedia suspensa prancha quadrada bear hover|Core|video
pm077|Prancha com passagem de antebraços para mãos|Abdômen|Peso corporal|prancha sobe desce comando troca de cotovelos para mãos|Core|video
pm078|Sustentação em canoa|Abdômen|Peso corporal|canoa parada sustentação oca hollow hold|Core|fotos
pm079|Abdominal com alcance aos pés elevados|Abdômen|Peso corporal|abdominal tocando pés elevados toque nos tornozelos toe reach|Core|fotos
pm080|Prancha com apoio alternado de um pé|Abdômen|Peso corporal|prancha nos antebraços com elevação alternada de perna|Core|fotos
pm081|Prancha lateral com joelho apoiado|Abdômen|Peso corporal|prancha de lado curta com apoio no joelho ponte lateral modificada|Core|fotos
pm082|Pressão isométrica cruzada de mão e joelho deitado|Abdômen|Peso corporal|pressão contralateral parada mão contra joelho oposto no solo|Core|fotos
pm083|Elevação de pernas estendidas no solo|Abdômen|Peso corporal|elevação bilateral de pernas retas deitado leg raise|Core|fotos
pm084|Liberação de adutores com rolo|Adutores|Rolo|automassagem da face interna da coxa no rolo|Liberação|video
pm085|Liberação de grande dorsal em decúbito lateral|Costas|Rolo|automassagem da lateral das costas dorsal no rolo|Liberação|video
pm086|Liberação de fibulares com rolo|Panturrilhas|Rolo|automassagem face externa da perna fibular no rolo|Liberação|fotos
pm087|Remada sentada com elástico|Costas|Elástico|remada baixa sentado faixa nos pés puxar elástico|Força|video
pm088|Puxada alta com elástico ancorado|Costas|Elástico|puxada vertical ajoelhada faixa presa no alto costas|Força|video
pm089|Supino em pé com elástico|Peito|Elástico|empurrar elástico em pé pressão de peito com faixa|Força|video
pm090|Rosca de bíceps com elástico|Bíceps|Elástico|rosca direta em pé faixa elástica pisada|Força|video
pm091|Extensão de tríceps com elástico ancorado|Tríceps|Elástico|tríceps na faixa alta empurrar elástico para baixo|Força|video
pm092|Abdução de quadril em pé com elástico|Glúteos|Elástico|abrir perna em pé miniband nos tornozelos abdutor|Força|video
pm093|Agachamento com miniband nos joelhos|Quadríceps|Elástico|agachar com faixa circular acima dos joelhos agachamento elástico curto|Força|video
pm094|Elevação pélvica com miniband|Glúteos|Elástico|ponte no solo faixa elástica nas coxas miniband|Força|video
pm095|Agachamento unilateral até o banco|Quadríceps|Banco|agachar em uma perna até o banco pistol assistido por banco|Força|video
pm096|Flexão de braços com mãos no banco e pegada estreita|Tríceps|Banco|flexão inclinada fechada mãos próximas no banco|Força|video
pm097|Flexão de joelhos unilateral na bola suíça|Posteriores|Bola suíça|mesa flexora de uma perna na bola suíça ponte e flexão unilateral|Força|video
pm098|Agachamento lateral sem carga|Quadríceps|Peso corporal|agachamento para o lado base aberta peso do corpo|Força|fotos
pm099|Afundo cruzado sem carga|Glúteos|Peso corporal|passada cruzada para trás reverência curtsy lunge|Força|fotos
pm100|Afundo estático sem carga|Quadríceps|Peso corporal|agachamento dividido parado passada estática split squat|Força|fotos
pm101|Agachamento cossaco|Adutores|Peso corporal|agachamento lateral profundo cossack com ponta do pé elevada|Força|fotos
pm102|Adução de quadril deitado de lado|Adutores|Peso corporal|elevação da perna de baixo deitado lateral parte interna da coxa|Força|fotos
pm103|Abdução de quadril deitado de lado|Glúteos|Peso corporal|elevação da perna de cima deitado lateral abdutor|Força|fotos
pm104|Elevação de panturrilha unilateral em pé|Panturrilhas|Peso corporal|subir na ponta de um pé gêmeos unilateral em pé|Força|fotos
pm105|Flexão de braços com quadril elevado|Ombros|Peso corporal|flexão em V invertido pike push up|Força|fotos
pm106|Flexão escapular no solo|Ombros|Peso corporal|flexão de escápulas prancha protração escapular push up plus|Força|fotos
pm107|Elevação de pernas deitado de bruços|Glúteos|Peso corporal|extensão de quadril de barriga para baixo elevar as duas pernas|Força|fotos
pm108|Ponte de glúteo com plantas dos pés unidas|Glúteos|Peso corporal|ponte borboleta sapinho frog pump|Força|fotos
pm109|Elevação de pontas dos pés na parede|Panturrilhas|Peso corporal|tibial anterior levantar antepé encostado na parede dorsiflexão|Força|fotos
pm110|Caminhada de calcanhares a partir da ponte|Posteriores|Peso corporal|ponte com passinhos afastando os pés caminhada dos posteriores walkout|Força|fotos
pm111|Salto de corda no ritmo de boxe|Panturrilhas|Corda|pular corda passo de boxeador boxer step|Cardio|video
pm112|Salto de corda cruzando os braços|Corpo inteiro|Corda|pular corda cruzada cruzamento de braços criss cross|Cardio|video
pm113|Salto de corda em deslocamento lateral|Panturrilhas|Corda|pular corda esqui saltos de lado com pés juntos|Cardio|video
pm114|Ondas alternadas com corda naval|Corpo inteiro|Corda naval|cordas navais batidas alternadas ondas verticais battle rope|Cardio|video
pm115|Ondas simultâneas com corda naval|Corpo inteiro|Corda naval|cordas navais ondas duplas braços juntos|Cardio|video
pm116|Círculos para fora com corda naval|Ombros|Corda naval|cordas navais giros externos círculos de braços|Cardio|video
pm117|Esqui ergométrico com puxada dupla|Corpo inteiro|Máquina|simulador de esqui puxada simultânea ski erg|Cardio|video
pm118|Pedalada na bicicleta de resistência a ar|Corpo inteiro|Máquina|bicicleta com ventilador bicicleta de ar air bike|Cardio|video
pm119|Bicicleta de braços sentada|Ombros|Máquina|ergômetro de membros superiores pedal de mãos bicicleta manual|Cardio|video
pm120|Corrida em esteira curva sem motor|Corpo inteiro|Máquina|corrida em esteira côncava autopropelida curva|Cardio|video
pm121|Escalador vertical ergométrico|Corpo inteiro|Máquina|simulador de escalada vertical escalador mecânico|Cardio|video
pm122|Caminhada para trás em pista plana|Quadríceps|Peso corporal|andar de costas caminhada retrógrada no plano|Cardio|fotos
pm123|Marcha resistida com elástico na cintura|Glúteos|Elástico|marcha para frente contra faixa elástica na cintura|Cardio|fotos
pm124|Corrida lateral em zigue-zague|Corpo inteiro|Peso corporal|deslocamento lateral em ziguezague corrida entre marcas|Cardio|fotos
pm125|Mobilização do tornozelo com faixa ancorada|Panturrilhas|Elástico|dorsiflexão do tornozelo ajoelhado com elástico|Mobilidade|video
pm126|Abertura diagonal de ombros com faixa|Ombros|Elástico|abertura alternada em diagonal com elástico pull apart diagonal|Mobilidade|video
pm127|Deslizamento dos antebraços com rolo na parede|Ombros|Rolo|elevação de antebraços na parede com rolo wall slide|Mobilidade|video
pm128|Círculos de pelve sentado na bola suíça|Glúteos|Bola suíça|circundução pélvica sentada em bola de estabilidade|Mobilidade|video
pm129|Deslizamento frontal de ombros na bola suíça|Costas|Bola suíça|flexão de ombros de joelhos com mãos na bola|Mobilidade|video
pm130|Agachamento assistido com abertura torácica|Costas|Fita de suspensão|agachamento com rotação de tronco na fita|Mobilidade|video
pm131|Rotação de tronco em suspensão com braços estendidos|Abdômen|Fita de suspensão|rotação torácica com braços longos na fita de suspensão|Mobilidade|video
pm132|Rotação interna de quadril sentado no banco|Glúteos|Banco|rotação medial do quadril sentado perna para fora|Mobilidade|video
pm133|Mobilidade de punho com apoio no banco|Antebraços|Banco|balanço para extensão dos punhos no banco|Mobilidade|video
pm134|Halo em meio-ajoelhado com kettlebell|Ombros|Kettlebell|círculo do peso ao redor da cabeça com um joelho no solo|Mobilidade|video
pm135|Rotação de tronco com bastão sobre os ombros|Costas|Bastão|giro de tronco em pé com bastão nas costas|Mobilidade|video
pm136|Flexão de ombros deitada com bastão|Ombros|Bastão|elevação de braços de costas no chão com bastão|Mobilidade|video
pm137|Rotação externa assistida com bastão|Ombros|Bastão|rotação lateral do ombro guiada por bastão|Mobilidade|fotos
pm138|Abertura de braços deitado ao longo do rolo|Peito|Rolo|abertura dinâmica dos braços sobre rolo longitudinal|Mobilidade|fotos
pm139|Pronação e supinação do antebraço com halter leve|Antebraços|Halteres|giro do antebraço palma para cima e para baixo com peso|Mobilidade|fotos
pm140|Inclinação pélvica para frente e atrás na bola suíça|Abdômen|Bola suíça|anteversão e retroversão sentado na bola basculação da pelve|Mobilidade|fotos
pm141|Arrasto de trenó para trás|Quadríceps|Trenó|caminhada de costas puxando trenó arrasto reverso|Funcional|video
pm142|Tração de trenó com corda sentado|Costas|Trenó|puxada de trenó mão sobre mão com corda|Funcional|video
pm143|Arrasto lateral de trenó|Glúteos|Trenó|deslocamento lateral com trenó na alça|Funcional|video
pm144|Arremesso rotacional de bola contra a parede|Abdômen|Bola medicinal|lançamento de bola medicinal com giro na parede|Funcional|video
pm145|Agachamento com arremesso de bola na parede|Corpo inteiro|Bola medicinal|agachar e lançar a bola medicinal ao alvo wall ball|Funcional|video
pm146|Avanço com rotação de bola medicinal|Quadríceps|Bola medicinal|passada à frente com giro de tronco e bola|Funcional|video
pm147|Transporte de bola medicinal junto ao peito|Corpo inteiro|Bola medicinal|caminhada abraçando bola medicinal transporte frontal|Funcional|video
pm148|Remada em suspensão com abertura unilateral|Costas|Fita de suspensão|remada unilateral com rotação na fita power pull|Funcional|video
pm149|Avanço lateral assistido em suspensão|Glúteos|Fita de suspensão|passada lateral com auxílio das fitas|Funcional|video
pm150|Swing com troca de mãos|Glúteos|Kettlebell|balanço alternado de kettlebell mão a mão|Funcional|video
pm151|Encaixe do kettlebell no ombro a partir do chão|Corpo inteiro|Kettlebell|levantamento ao ombro com peso russo clean do chão|Funcional|video
pm152|Caminhada com dois kettlebells nos ombros|Abdômen|Kettlebell|transporte em posição frontal dupla caminhada double rack|Funcional|video
pm153|Agachamento com pressão de halteres acima da cabeça|Corpo inteiro|Halteres|agachamento e desenvolvimento com halteres thruster|Funcional|video
pm154|Remada renegada com flexão|Costas|Halteres|flexão de braços com remada alternada em halteres|Funcional|video
pm155|Avanço lateral com halter em taça|Glúteos|Halteres|passada para o lado com halter vertical goblet lateral|Funcional|video
pm156|Afundo reverso com flexão de cotovelos|Bíceps|Halteres|passada para trás combinada com rosca de halteres|Funcional|fotos
pm157|Agachamento com remada elástica|Costas|Elástico|agachar e puxar a faixa em remada|Funcional|fotos
pm158|Agachamento com bola suíça na parede|Quadríceps|Bola suíça|agachamento com bola de estabilidade apoiada nas costas|Funcional|fotos
pm159|Alongamento de quadríceps com pé apoiado no banco|Quadríceps|Banco|alongar a frente da coxa ajoelhado junto ao banco couch stretch|Alongamento|video
pm160|Alongamento do flexor do quadril deitado no banco|Quadríceps|Banco|alongamento do iliopsoas na borda do banco posição de Thomas|Alongamento|video
pm161|Alongamento de adutores com calcanhar no banco|Adutores|Banco|alongar parte interna da coxa em pé com apoio lateral|Alongamento|video
pm162|Alongamento de glúteo sentado no banco|Glúteos|Banco|alongar piriforme sentado em quatro no banco|Alongamento|video
pm163|Alongamento de dorsal em suspensão|Costas|Fita de suspensão|alongar grande dorsal segurando a fita de suspensão|Alongamento|video
pm164|Alongamento peitoral em suspensão|Peito|Fita de suspensão|abertura peitoral com fita ancorada atrás do corpo|Alongamento|fotos
pm165|Alongamento de panturrilha sentado com elástico|Panturrilhas|Elástico|alongar a batata da perna com faixa nos pés|Alongamento|fotos
pm166|Alongamento de cadeia anterior sobre a bola suíça|Corpo inteiro|Bola suíça|extensão do tronco apoiado na bola de estabilidade|Alongamento|fotos
pm167|Alongamento de peitoral em cruz sobre rolo|Peito|Rolo|abertura peitoral estática em T com rolo transversal|Alongamento|fotos
pm168|Alongamento de tríceps com bastão atrás das costas|Tríceps|Bastão|alongar a parte posterior do braço com auxílio de bastão|Alongamento|fotos
pm169|Salto na caixa a partir da posição sentada|Quadríceps|Caixa|salto do banco para a caixa box jump sentado|Pliometria|video
pm170|Salto unilateral para caixa baixa|Quadríceps|Caixa|salto em um pé para plataforma baixa|Pliometria|video
pm171|Queda da caixa com salto vertical|Quadríceps|Caixa|salto em profundidade com rebote para cima depth jump|Pliometria|video
pm172|Lançamento de bola medicinal para trás por cima da cabeça|Corpo inteiro|Bola medicinal|arremesso posterior de medicine ball sobre a cabeça|Pliometria|video
pm173|Passe explosivo de peito ajoelhado|Peito|Bola medicinal|arremesso de peito de joelhos com bola medicinal|Pliometria|video
pm174|Arremesso lateral de bola com salto|Corpo inteiro|Bola medicinal|salto e lançamento rotacional lateral de medicine ball|Pliometria|video
pm175|Flexão explosiva com palmas|Peito|Peso corporal|flexão de braços com palma no ar clap push up|Pliometria|fotos
pm176|Saltos alternados de passada longa|Glúteos|Peso corporal|passadas saltadas alternadas no plano bounding|Pliometria|fotos
pm177|Prancha com círculos dos antebraços na bola suíça|Abdômen|Bola suíça|prancha girando os cotovelos na bola mexer a panela stir the pot|Core|video
pm178|Rolamento à frente ajoelhado com bola suíça|Abdômen|Bola suíça|extensão de tronco ajoelhado com antebraços na bola rollout|Core|video
pm179|Passagem de bola suíça dos pés para as mãos|Abdômen|Bola suíça|transferência da bola entre tornozelos e mãos abdominal canivete|Core|video
pm180|Prancha com recolhimento oblíquo de joelhos em suspensão|Abdômen|Fita de suspensão|prancha suspensa com joelhos alternando de lado abdominal oblíquo na fita|Core|video
pm181|Elevação de quadril em V na suspensão|Abdômen|Fita de suspensão|prancha canivete invertido na fita de suspensão pike|Core|video
pm182|Pressão antirrotação ajoelhada com elástico|Abdômen|Elástico|pressão Pallof nos dois joelhos com faixa lateral|Core|fotos
pm183|Inseto morto com elástico ancorado|Abdômen|Elástico|inseto morto com tração de faixa acima da cabeça dead bug|Core|fotos
pm184|Prancha alta com arrasto de halter|Abdômen|Halteres|prancha com puxada de halter por baixo do corpo|Core|fotos
pm185|Elevação diagonal na polia baixa|Abdômen|Polia|puxada de baixo para cima na polia em diagonal reverse wood chop|Core|fotos
pm186|Abdominal com lançamento de bola medicinal|Abdômen|Bola medicinal|subida abdominal e passe de bola sit up com arremesso|Core|fotos
pm187|Flexão lateral em pé com halter|Abdômen|Halteres|inclinação lateral do tronco com peso unilateral side bend|Core|fotos
pm188|Liberação de tríceps com rolo no banco|Tríceps|Rolo|automassagem da parte de trás do braço com rolo elevado|Liberação|video
pm189|Liberação de bíceps com rolo na mesa|Bíceps|Rolo|automassagem anterior do braço sobre rolo em apoio elevado|Liberação|fotos
pm190|Liberação de flexores do antebraço com rolo|Antebraços|Rolo|automassagem da face interna do antebraço com rolo|Liberação|fotos
pm191|Levantamento terra romeno com halteres|Posteriores|Halteres|stiff romeno com dois halteres peso morto romeno|Força|video
pm192|Levantamento romeno unilateral com halteres|Posteriores|Halteres|stiff em uma perna com dois halteres avião com pesos|Força|video
pm193|Elevação pélvica com halter apoiado no quadril|Glúteos|Halteres|ponte no solo com halter sobre a pelve|Força|video
pm194|Agachamento dividido com o pé da frente elevado e halteres|Quadríceps|Halteres|afundo estático em déficit com dois halteres pé da frente no degrau|Força|video
pm195|Passada lateral com halteres ao lado do corpo|Glúteos|Halteres|afundo lateral com dois halteres nas mãos|Força|video
pm196|Panturrilha unilateral com halter|Panturrilhas|Halteres|elevação de calcanhar em um pé com peso livre|Força|video
pm197|Supino com halteres em pegada neutra|Peito|Halteres|supino reto pegada paralela com halteres palmas voltadas para dentro|Força|video
pm198|Supino declinado com halteres|Peito|Halteres|supino com pesos livres em banco declinado|Força|video
pm199|Supino com pressão entre os halteres|Peito|Halteres|supino fechado apertando os halteres squeeze press|Força|video
pm200|Crucifixo declinado com halteres|Peito|Halteres|abertura de braços com halteres em declive fly declinado|Força|video
pm201|Remada alta com halteres|Ombros|Halteres|puxada vertical com dois halteres remada em pé|Força|video
pm202|Elevação em Y no banco inclinado|Trapézio|Halteres|elevação diagonal em ípsilon de bruços no banco com pesos|Força|video
pm203|Rosca inclinada com halteres|Bíceps|Halteres|rosca de bíceps com encosto inclinado e halteres|Força|video
pm204|Rosca martelo cruzada|Bíceps|Halteres|rosca diagonal alternada com pegada neutra martelo cruzado|Força|video
pm205|Tríceps francês unilateral com halter|Tríceps|Halteres|extensão de um braço atrás da cabeça com halter|Força|video
pm206|Levantamento terra com kettlebell|Glúteos|Kettlebell|peso morto com kettlebell entre os pés terra com peso russo|Força|video
pm207|Desenvolvimento em meio-ajoelhado com kettlebell|Ombros|Kettlebell|press unilateral com joelho no solo e peso russo|Força|video
pm208|Rosca aranha com halteres|Bíceps|Halteres|rosca de bruços com pesos livres spider curl|Força|fotos
pm209|Rosca Scott com halteres|Bíceps|Halteres|rosca no apoio inclinado com halteres banco Scott|Força|fotos
pm210|Desenvolvimento alternado com halteres|Ombros|Halteres|press em pé alternando os braços com halteres|Força|fotos
pm211|Elevação no plano escapular com halteres|Ombros|Halteres|elevação diagonal em pé com halteres no plano da escápula scaption|Força|fotos
pm212|Rotação externa deitado de lado com halter|Ombros|Halteres|rotação lateral do ombro em decúbito lateral com halter|Força|fotos
pm213|Crucifixo invertido no banco inclinado|Ombros|Halteres|voador inverso de bruços com halteres e apoio inclinado|Força|fotos
pm214|Elevação lateral deitado de lado|Ombros|Halteres|abertura lateral de ombro em decúbito lateral com halter|Força|fotos
pm215|Elevação pélvica com kettlebell|Glúteos|Kettlebell|ponte com peso russo no quadril no chão|Força|fotos
pm216|Afundo reverso com kettlebell em taça|Glúteos|Kettlebell|passada para trás com kettlebell junto ao peito goblet|Força|fotos
pm217|Supino duplo no solo com kettlebells|Peito|Kettlebell|supino com dois pesos russos deitado no chão floor press|Força|fotos
pm218|Rosca de bíceps em suspensão|Bíceps|Fita de suspensão|rosca de braços com fita de suspensão|Força|fotos
pm219|Extensão de tríceps em suspensão|Tríceps|Fita de suspensão|extensão dos cotovelos de frente para fora na fita|Força|fotos
pm220|Flexão de joelhos em suspensão|Posteriores|Fita de suspensão|flexora com calcanhares nas alças da fita|Força|fotos
pm221|Agachamento com chute frontal alternado|Quadríceps|Peso corporal|agachar e chutar à frente com pernas alternadas|Cardio|video
pm222|Toque de mão no joelho oposto em pé|Abdômen|Peso corporal|marcha cruzada mão no joelho contrário|Cardio|video
pm223|Deslocamento em estrela sem salto|Glúteos|Peso corporal|passo multidirecional em estrela com retorno ao centro|Cardio|video
pm224|Corrida em oito entre dois cones|Corpo inteiro|Peso corporal|corrida em figura de oito ao redor de cones|Cardio|video
pm225|Salto duplo de corda|Panturrilhas|Corda|pular corda com duas passagens por salto double under|Cardio|video
pm226|Ondas laterais com corda naval|Ombros|Corda naval|cordas navais ondas para os lados lado a lado|Cardio|video
pm227|Batida de corda naval com passo reverso|Corpo inteiro|Corda naval|batida dupla de cordas navais com afundo para trás|Cardio|video
pm228|Toques rápidos dentro e fora de um quadrado|Panturrilhas|Peso corporal|passos rápidos abre e fecha dentro e fora da marcação|Cardio|video
pm229|Polichinelo com braços e pernas cruzados|Corpo inteiro|Peso corporal|polichinelo cruzado alternado à frente cross jack|Cardio|video
pm230|Marcha frontal com socos alternados|Corpo inteiro|Peso corporal|marcha com soco frontal cruzado alternado|Cardio|fotos
pm231|Passo de mambo com troca de base|Quadríceps|Peso corporal|passo de dança mambo à frente alternando o pé de saída|Cardio|fotos
pm232|Deslocamento em quadrado com recuo|Corpo inteiro|Peso corporal|passos em quadrado com caminhada para trás|Cardio|fotos
pm233|Transição da cócoras para extensão de joelhos|Posteriores|Peso corporal|esticar as pernas a partir da cócoras agachar e alongar|Mobilidade|video
pm234|Rotação de quadril em pé com joelho flexionado|Glúteos|Peso corporal|abrir e fechar o quadril de pé sobre uma perna abrir a porteira|Mobilidade|video
pm235|Avanço com inclinação lateral dinâmica|Corpo inteiro|Peso corporal|passada à frente com alcance lateral do braço|Mobilidade|video
pm236|Passagem de 90/90 para ajoelhado alto|Glúteos|Peso corporal|transição de quadril noventa noventa para os dois joelhos shin box|Mobilidade|video
pm237|Dorsiflexão em afundo com deslocamento lateral|Panturrilhas|Peso corporal|mobilidade do tornozelo em diagonal com um joelho apoiado|Mobilidade|video
pm238|Círculos escapulares em quatro apoios|Ombros|Peso corporal|círculos das escápulas em posição de mesa|Mobilidade|video
pm239|Anjo invertido deitado de bruços|Costas|Peso corporal|arco de braços deitado de barriga para baixo anjo na neve invertido|Mobilidade|video
pm240|Rotação externa de quadril em decúbito ventral|Glúteos|Peso corporal|rotação lateral do quadril de bruços com joelho dobrado|Mobilidade|video
pm241|Extensão alternada de joelhos em posição de mesa|Posteriores|Peso corporal|extensão ativa dos joelhos em noventa graus deitado|Mobilidade|video
pm242|Flexão plantar e dorsal alternada na parede|Panturrilhas|Peso corporal|balanço de calcanhares e pontas dos pés com apoio na parede|Mobilidade|video
pm243|Dissociação dos dedos dos pés|Pés|Peso corporal|elevar dedão e dedos menores separadamente ioga dos dedos dos pés|Mobilidade|fotos
pm244|Elevação do arco plantar sem enrolar os dedos|Pés|Peso corporal|encurtamento do pé ativação do arco curto short foot|Mobilidade|fotos
pm245|Rotação cervical ativa sentada|Trapézio|Peso corporal|giro ativo do pescoço sentado rotação da cabeça|Mobilidade|fotos
pm246|Inclinação pélvica no solo com joelhos flexionados|Abdômen|Peso corporal|basculação pélvica deitada retroversão e anteversão|Mobilidade|fotos
pm247|Levantamento da ponta da barra ao ombro|Corpo inteiro|Barra|levantamento da barra ancorada até o ombro landmine clean|Funcional|video
pm248|Pressão rotacional com barra ancorada|Ombros|Barra|desenvolvimento unilateral com giro na base landmine rotational press|Funcional|video
pm249|Agachamento com pressão da barra ancorada|Corpo inteiro|Barra|agachamento e desenvolvimento com barra na base landmine thruster|Funcional|video
pm250|Avanço reverso com pressão da barra ancorada|Corpo inteiro|Barra|passada para trás com desenvolvimento unilateral na barra ancorada|Funcional|video
pm251|Rotação em arco com barra ancorada|Abdômen|Barra|arco lateral com ponta de barra rotação landmine 180|Funcional|video
pm252|Caminhada com kettlebell invertido ao ombro|Antebraços|Kettlebell|caminhada com kettlebell de fundo para cima bottoms up carry|Funcional|video
pm253|Agachamento lateral com kettlebell|Glúteos|Kettlebell|afundo lateral com kettlebell em cálice|Funcional|video
pm254|Agachamento ajoelhado com kettlebell ao peito|Glúteos|Kettlebell|sentar nos calcanhares e elevar o quadril com kettlebell ajoelhado|Funcional|video
pm255|Arrasto de halter em posição de urso|Abdômen|Halteres|puxar o halter por baixo do corpo em quatro apoios suspensos bear drag|Funcional|video
pm256|Subida no banco com desenvolvimento de halteres|Corpo inteiro|Halteres|subida no degrau com desenvolvimento acima da cabeça step up press|Funcional|video
pm257|Levantamento de halter do chão acima da cabeça|Corpo inteiro|Halteres|arranco unilateral com halter do chão dumbbell snatch|Funcional|video
pm258|Elevação diagonal da bola do chão até o ombro|Corpo inteiro|Bola medicinal|elevação cruzada de bola medicinal de baixo para cima|Funcional|video
pm259|Deslocamento lateral com passe de bola em dupla|Corpo inteiro|Bola medicinal|passos de lado e passe de peito com parceiro e bola medicinal|Funcional|video
pm260|Ondas alternadas com corda naval em agachamento|Corpo inteiro|Corda naval|ondas alternadas de corda naval em agachamento isométrico|Funcional|video
pm261|Tração de corda naval com passos para trás|Costas|Corda naval|puxada da corda grossa recuando com as duas mãos|Funcional|fotos
pm262|Agachamento unilateral assistido em suspensão|Quadríceps|Fita de suspensão|agachamento pistola com ajuda de fitas de suspensão|Funcional|fotos
pm263|Abertura em Y em suspensão|Ombros|Fita de suspensão|elevação dos braços em ípsilon nas fitas de suspensão Y raise|Funcional|fotos
pm264|Caminhada com trenó preso à cintura|Corpo inteiro|Trenó|arrasto de trenó com cinto marcha resistida à frente|Funcional|fotos
pm265|Alongamento de adutores na postura da rã|Adutores|Peso corporal|abertura de quadris de joelhos alongamento da rã|Alongamento|video
pm266|Alongamento do piriforme em pé com apoio|Glúteos|Peso corporal|alongamento de glúteo em quatro em pé com suporte|Alongamento|video
pm267|Alongamento posterior em pé com pés cruzados|Posteriores|Peso corporal|dobrar o quadril com as pernas cruzadas em pé|Alongamento|video
pm268|Alongamento dos flexores dos dedos dos pés ajoelhado|Pés|Peso corporal|alongar a sola do pé e os dedos com os joelhos apoiados|Alongamento|video
pm269|Alongamento lateral sentado com pernas afastadas|Costas|Peso corporal|inclinação de lado sentado em abertura de pernas|Alongamento|fotos
pm270|Alongamento de quadríceps deitado de lado|Quadríceps|Peso corporal|alongamento da parte da frente da coxa em decúbito lateral|Alongamento|fotos
pm271|Alongamento do elevador da escápula sentado|Trapézio|Peso corporal|alongamento do pescoço olhando para a axila|Alongamento|fotos
pm272|Alongamento dos flexores de quadril em pé com passada|Quadríceps|Peso corporal|alongamento anterior do quadril na passada em pé|Alongamento|fotos
pm273|Saltos em sequência sobre barreiras baixas|Quadríceps|Peso corporal|saltos consecutivos com os dois pés sobre obstáculos|Pliometria|video
pm274|Salto com um quarto de giro|Quadríceps|Peso corporal|salto com rotação de noventa graus|Pliometria|video
pm275|Saltos em quatro direções sobre cruz no solo|Panturrilhas|Peso corporal|saltos em cruz frente lado trás e lado|Pliometria|video
pm276|Salto em distância com três impulsos|Quadríceps|Peso corporal|três saltos horizontais seguidos com os dois pés salto triplo parado|Pliometria|video
pm277|Salto para frente em um pé com retorno em dois|Glúteos|Peso corporal|salto horizontal com saída unilateral e volta bilateral|Pliometria|video
pm278|Salto vertical com corrida de aproximação|Quadríceps|Peso corporal|salto para cima após corrida curta de aproximação|Pliometria|video
pm279|Saltitos de tornozelo em um pé|Panturrilhas|Peso corporal|pequenos saltos unilaterais com ação de tornozelo pogo unilateral|Pliometria|fotos
pm280|Rolamento com barra a partir dos joelhos|Abdômen|Barra|rolamento abdominal ajoelhado com anilhas barbell rollout|Core|video
pm281|Elevação lateral dos joelhos na barra fixa|Abdômen|Barra|elevação oblíqua de joelhos pendurado na barra|Core|video
pm282|Prancha lateral de Copenhagen curta|Adutores|Banco|ponte lateral curta com joelho de cima no banco Copenhagen|Core|video
pm283|Prancha com balanço do corpo em suspensão|Abdômen|Fita de suspensão|serrote em prancha com pés nas fitas body saw|Core|video
pm284|Passagem de kettlebell sob a prancha|Abdômen|Kettlebell|arrasto cruzado de kettlebell na prancha alta|Core|video
pm285|Prancha lateral com pés na bola suíça|Abdômen|Bola suíça|ponte lateral com tornozelos sobre bola suíça|Core|video
pm286|Pressão antirrotação na polia com passo lateral|Abdômen|Polia|pressão Pallof na polia com afastamento lateral|Core|fotos
pm287|Flexão lateral ajoelhada na polia|Abdômen|Polia|inclinação lateral de tronco de joelhos com cabo alto|Core|fotos
pm288|Abdominal reverso no banco inclinado|Abdômen|Banco|elevação da pelve no banco inclinado abdominal invertido|Core|fotos
pm289|Canoa com balanço do corpo|Abdômen|Peso corporal|balanço em posição oca canoa dinâmica hollow rock|Core|fotos
pm290|Liberação da planta do pé com bola|Pés|Bola de massagem|automassagem da sola do pé com bolinha|Liberação|video
pm291|Liberação de peitoral com bola na parede|Peito|Bola de massagem|automassagem do peitoral com bolinha contra a parede|Liberação|video
pm292|Liberação de glúteo com bola na parede|Glúteos|Bola de massagem|automassagem da nádega com bola apoiada na parede|Liberação|fotos
pm293|Levantamento terra com barra hexagonal|Glúteos|Barra|levantamento com trap bar terra com barra de pegadas laterais|Força|video
pm294|Levantamento terra com barra sobre blocos|Posteriores|Barra|levantamento parcial com anilhas apoiadas em blocos block pull|Força|video
pm295|Bom dia com barra|Posteriores|Barra|inclinação de tronco com barra nas costas good morning|Força|video
pm296|Elevação pélvica unilateral com barra|Glúteos|Barra|impulso de quadril em uma perna no banco com barra hip thrust unilateral|Força|video
pm297|Agachamento com barra até a caixa|Quadríceps|Barra|agachamento na caixa com barra nas costas box squat|Força|video
pm298|Agachamento Zercher|Quadríceps|Barra|agachamento com barra na dobra dos cotovelos Zercher squat|Força|video
pm299|Agachamento com barra acima da cabeça|Quadríceps|Barra|agachamento de arranco com barra sobre a cabeça overhead squat|Força|video
pm300|Avanço reverso com barra|Quadríceps|Barra|passada para trás com barra nas costas afundo reverso|Força|video
pm301|Supino declinado com barra|Peito|Barra|supino em banco negativo com barra|Força|video
pm302|Supino no solo com barra|Peito|Barra|supino deitado no chão com barra floor press|Força|video
pm303|Remada cavalinho com barra|Costas|Barra|remada em T com ponta de barra fixa na base remada landmine|Força|video
pm304|Remada curvada supinada com barra|Costas|Barra|remada inclinada com barra e palmas para cima pegada inversa|Força|video
pm305|Rosca de bíceps no banco inclinado de bruços com barra|Bíceps|Barra|rosca aranha de peito apoiado com barra spider curl|Força|video
pm306|Rosca com barra arrastada pelo tronco|Bíceps|Barra|rosca arrastada com barra junto ao corpo drag curl|Força|video
pm307|Extensão de quadril na polia entre as pernas|Glúteos|Polia|puxada entre as pernas com corda na polia baixa pull through|Força|video
pm308|Abdução de quadril na polia|Glúteos|Polia|abertura da perna na polia com tornozeleira|Força|video
pm309|Adução de quadril na polia|Adutores|Polia|fechamento da perna com tornozeleira no cabo|Força|video
pm310|Flexão de joelho na polia baixa|Posteriores|Polia|flexora em pé com tornozeleira na polia|Força|video
pm311|Agachamento com polia baixa|Quadríceps|Polia|agachamento de frente para a torre de cabos|Força|video
pm312|Leg press horizontal unilateral|Quadríceps|Máquina|prensa horizontal de pernas com um pé leg press de uma perna|Força|video
pm313|Agachamento pendular|Quadríceps|Máquina|agachamento na máquina de pêndulo pendulum squat|Força|video
pm314|Elevação pélvica na máquina|Glúteos|Máquina|impulso pélvico no aparelho glute drive hip thrust máquina|Força|fotos
pm315|Panturrilha na máquina de agachamento hack|Panturrilhas|Máquina|elevação de calcanhares no aparelho hack|Força|fotos
pm316|Agachamento com cinto na máquina|Quadríceps|Máquina|agachamento com carga no cinto belt squat|Força|fotos
pm317|Supino declinado na máquina|Peito|Máquina|pressão de peito na máquina em trajetória descendente|Força|fotos
pm318|Mergulho na máquina assistida|Tríceps|Máquina|paralelas com contrapeso na máquina assistida gravitron|Força|fotos
pm319|Extensão de tríceps na máquina|Tríceps|Máquina|extensão de cotovelos no aparelho sentado|Força|fotos
pm320|Rosca de bíceps na máquina com braços ao lado|Bíceps|Máquina|flexão de cotovelos sentada na máquina com apoio lateral|Força|fotos
pm321|Crucifixo invertido unilateral na máquina|Ombros|Máquina|abertura inversa com um braço no aparelho voador reverso unilateral|Força|fotos
pm322|Pullover deitado com polia baixa|Costas|Polia|puxada de braços estendidos no banco com cabo baixo pullover|Força|fotos
pm323|Elevação lateral na polia por trás do corpo|Ombros|Polia|abertura lateral unilateral com cabo passando atrás das costas|Força|fotos
pm324|Remada alta com corda na polia|Ombros|Polia|puxada vertical com corda na polia baixa remada em pé|Força|fotos
pm325|Remada unilateral ajoelhada na polia alta|Costas|Polia|remada de um braço na polia alta em meio-ajoelhado|Força|fotos
pm326|Rotação externa de ombro na polia|Ombros|Polia|giro do ombro para fora com cabo e cotovelo junto ao tronco|Força|fotos
pm327|Rotação interna de ombro na polia|Ombros|Polia|giro do ombro para dentro na polia junto ao corpo|Força|fotos
pm328|Rosca de bíceps de costas para a polia|Bíceps|Polia|rosca unilateral com cabo atrás do corpo rosca bayesiana|Força|fotos
pm329|Extensão de punho na polia|Antebraços|Polia|rosca inversa de punho no cabo com antebraço apoiado|Força|fotos
pm330|Rosca de bíceps em cruz na polia alta|Bíceps|Polia|rosca dupla de braços abertos no crossover alto|Força|fotos`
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
