// Source data for review and local testing. The release builder projects the approved subset.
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
pm270|Alongamento de quadríceps em pé com apoio|Quadríceps|Peso corporal|alongamento da frente da coxa em pé segurando o tornozelo com apoio|Alongamento|fotos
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
pm111|Gire a corda com os punhos. Em pequenos saltos, transfira o peso suavemente de um pé para o outro enquanto o pé livre toca de leve o chão. Mantenha o ritmo.|Dar passadas altas de corrida ou pousar com o joelho travado.
pm112|Comece com saltos baixos. Quando a corda descer à frente, cruze os antebraços abaixo do peito e salte pelo laço. Descruze na volta seguinte e amorteça o contato.|Cruzar as mãos muito alto ou estreitar o laço ao aterrissar.
pm113|Com os pés próximos, salte alguns centímetros para o lado a cada passagem da corda. Amorteça a aterrissagem e mude de lado sem parar o giro dos punhos.|Aumentar tanto a distância que a corda prende nos pés.
pm114|Confira o ponto de fixação e segure uma ponta em cada mão. Flexione um pouco joelhos e quadris. Suba um braço enquanto desce o outro para criar ondas alternadas até a âncora.|Encolher os ombros ou balançar o tronco para produzir as ondas.
pm115|Com as pontas da corda firme nas mãos e a base estável, eleve as duas mãos juntas e baixe-as ao mesmo tempo. Mantenha as ondas regulares sem puxar a corda para trás.|Esticar a corda até perder a folga ou estender a lombar a cada subida.
pm116|Mantenha os joelhos soltos e a corda ancorada. Com uma ponta em cada mão, desenhe círculos espelhados que abrem para fora e voltam pelo centro.|Usar círculos grandes demais para controlar o tronco ou unir as pontas da corda.
pm117|De frente para o aparelho, comece com as alças altas. Dobre quadris e joelhos enquanto puxa as duas alças para baixo, terminando junto às coxas. Estenda-se para recuperar.|Puxar só com os braços ou arredondar a lombar no fim da descida.
pm118|Regule o selim para manter leve flexão no joelho mais baixo. Pedale e acompanhe as alavancas móveis, empurrando uma enquanto puxa a outra.|Balançar o quadril no selim ou agarrar os apoios com os ombros elevados.
pm119|Sente de frente para o eixo das manivelas, com os pés firmes. Segure as duas manoplas e gire de forma contínua, sem precisar se inclinar para alcançar a fase distante.|Tirar o quadril do banco ou travar os cotovelos a cada volta.
pm120|Familiarize-se com a lona em caminhada. Inicie a corrida com passos curtos na região central. Aumente a cadência aos poucos e volte ao centro para desacelerar antes de sair.|Avançar demais na curva ou tentar saltar da lona em movimento.
pm121|Ajuste as alças, suba nos apoios e estabilize o tronco. Pressione um pedal enquanto a alça do mesmo lado sobe. Alterne em passadas curtas e regulares.|Pendurar o peso nos braços ou deixar os pedais baterem no fim do curso.
pm122|Confira se o percurso é plano e está livre. Caminhe de costas em passos curtos, tocando o solo com a frente do pé e abaixando o calcanhar com controle.|Recuar depressa sem verificar o caminho ou cruzar os pés.
pm123|Fixe a faixa atrás de você em ponto estável. Mantenha o corpo levemente inclinado à frente e marche com passos curtos. Controle a volta sem deixar a faixa puxar de uma vez.|Dobrar só a cintura ou aumentar a distância além do limite da faixa.
pm124|Distribua as marcas com espaço livre. Avance na diagonal em passos laterais curtos, freie perto de cada marca e empurre o solo para trocar de direção.|Cruzar as pernas nas trocas ou tentar virar sem desacelerar.
pm125|Prenda a faixa em ponto baixo atrás do pé da frente e ajuste-a à dobra do tornozelo. Com o outro joelho no chão, leve o joelho da frente na direção dos dedos e volte com o calcanhar apoiado. Troque de lado.|Levantar o calcanhar ou deixar o joelho desviar para dentro.
pm126|Segure a faixa à frente do peito. Separe as pontas em diagonal, elevando uma mão enquanto abaixa a outra. Retorne devagar e inverta a diagonal.|Compensar com inclinação lateral do tronco ou soltar a tensão de uma vez.
pm127|De frente para a parede, apoie os antebraços paralelos no rolo. Mantenha leve pressão para fazê-lo subir e descer. Vá só até onde consegue manter as costelas baixas.|Arquear as costas para alcançar mais alto ou deixar o rolo escapar.
pm128|Sente no centro da bola com os dois pés afastados e firmes. Desenhe círculos pequenos com a pelve, transferindo o apoio entre os lados. Repita no outro sentido.|Girar o peito em bloco ou deixar os pés perderem contato com o chão.
pm129|Ajoelhe perto da bola e apoie as mãos sobre ela. Deslize a bola para a frente, levando o quadril um pouco para trás e baixando o peito entre os braços. Volte sem perder o apoio.|Empurrar a bola além do alcance ou forçar a lombar para baixo.
pm130|Teste a fixação e segure a alça com uma mão. Agache mantendo os pés inteiros no chão. Na posição baixa, abra o braço livre para cima acompanhando-o com o olhar. Volte ao centro, levante e mude de lado.|Puxar o corpo pela alça ou girar os joelhos junto com o peito.
pm131|Com o corpo levemente inclinado para trás e as alças juntas à frente, gire o peito e as mãos para um lado. Passe pelo centro e gire para o outro mantendo a pelve voltada para a frente.|Dobrar os cotovelos para fazer uma remada ou virar os pés.
pm132|Sente em banco firme com os joelhos dobrados. Mantendo uma coxa apoiada e o joelho no lugar, leve o pé para fora e retorne. Faça dos dois lados em amplitude confortável.|Deslizar a coxa para o lado ou erguer um dos lados da pelve.
pm133|Ajoelhe com as palmas no banco e os dedos para a frente. Avance os ombros aos poucos para distribuir o peso pela mão inteira e recue quando sentir uma tensão leve.|Descolar a base da palma ou insistir numa amplitude dolorosa.
pm134|Com um joelho apoiado e o outro pé à frente, segure um kettlebell leve pelas laterais da alça com a base para cima. Contorne a cabeça sem tocá-la. Inverta o sentido e troque a base.|Projetar a cabeça para abrir espaço ou perder o equilíbrio ao passar o peso atrás.
pm135|Apoie o bastão transversalmente na parte alta das costas, abaixo do pescoço. Segure as pontas e gire o peito para os lados mantendo os pés apoiados e o quadril estável.|Pressionar a cervical com o bastão ou girar os joelhos.
pm136|Deite de costas com os joelhos dobrados. Comece com o bastão sobre o peito e os braços alongados. Leve-o para trás da cabeça até o limite confortável e traga-o de volta.|Levantar as costelas para encostar o bastão no chão.
pm137|Mantenha o cotovelo do lado trabalhado junto ao tronco e dobrado em ângulo reto. Use a outra mão para guiar o bastão de modo que o antebraço se abra para fora. Volte e troque de lado.|Afastar o cotovelo da cintura ou usar a outra mão para forçar o fim do movimento.
pm138|Apoie cabeça, coluna e pelve no rolo longo. Com os pés firmes, aproxime as mãos sobre o peito e abra os braços em arco até uma amplitude cômoda. Feche e repita.|Deixar a cabeça sem suporte ou perder o equilíbrio ao abrir os braços.
pm139|Segure um halter leve no centro. Apoie o cotovelo flexionado junto ao tronco. Rode o antebraço de um lado para o outro sem dobrar o punho. Repita com a outra mão.|Acelerar com o ombro ou deixar o punho cair sob o peso.
pm140|Sente com os pés inteiros no chão e as mãos sobre o quadril. Incline a pelve devagar para a frente e para trás, sentindo a bola rolar poucos centímetros.|Balançar o tronco todo ou exagerar a curvatura lombar.
pm141|Em uma faixa livre, segure as duas alças de frente para o trenó. Incline o corpo inteiro levemente para trás, tensione as tiras e recue em passos curtos apoiando os pés por inteiro.|Iniciar com um tranco ou deixar os joelhos cederem para dentro.
pm142|Sente de frente para o trenó com os pés afastados e a corda presa à base. Puxe uma mão de cada vez em direção ao abdômen e deposite a sobra de corda ao lado do corpo.|Enrolar a corda nas mãos ou arredondar a coluna a cada puxada.
pm143|Fique de lado para o trenó e segure a alça junto ao tronco. Dê um passo lateral para longe da carga e aproxime o outro pé mantendo a tensão. Inverta o lado de trabalho.|Cruzar os pés ou inclinar o tronco na direção do trenó.
pm144|Use bola de rebote adequada e parede resistente, com a área livre. Leve a bola ao lado do quadril, gire quadris e peito em direção à parede e lance com as duas mãos. Amorteça a volta e troque de lado.|Girar o tronco com os pés travados ou receber a bola de braços rígidos.
pm145|Segure uma bola apropriada junto ao peito em frente a uma parede segura. Agache e, ao subir, estenda quadris, joelhos e braços para lançar a bola ao alto. Receba o retorno dobrando os joelhos.|Lançar cedo demais ou deixar os calcanhares saírem do chão durante o agachamento.
pm146|Com a bola junto ao peito, dê um passo à frente e flexione os dois joelhos. Gire o tronco para o lado da perna da frente, volte ao centro e empurre o chão para retornar. Alterne a base.|Desviar o joelho da frente para dentro quando o peito gira.
pm147|Abrace a bola à frente do peito com os cotovelos próximos ao corpo. Caminhe em linha reta com passos firmes mantendo o peso junto ao tronco e respiração regular.|Inclinar-se para trás para apoiar a bola na barriga ou perder a visão do trajeto.
pm148|Confira a ancoragem e segure a alça em uma mão. Incline o corpo em linha e abra o peito para o lado do braço livre. Puxe o cotovelo para trás enquanto alcança a fita com a outra mão. Retorne devagar e troque.|Deixar o quadril cair ou dar impulso com o pescoço.
pm149|Com a fita firme nas duas mãos, dê um passo para o lado. Flexione a perna que recebeu o peso e sente o quadril para trás, alongando a outra. Empurre o chão para voltar e repita do outro lado.|Ficar pendurado nas alças ou perder o apoio do calcanhar na perna dobrada.
pm150|Domine primeiro o balanço unilateral e use carga leve com espaço livre. Impulsione o peso pela extensão do quadril. Na altura do peito, assuma a alça com a outra mão antes de liberar a primeira e acompanhe a descida.|Arremessar o peso para trocar a pegada ou conduzir o balanço pela lombar.
pm151|Parta com o peso entre os pés. Flexione quadris e joelhos, agarre a alça e estenda as pernas guiando a carga rente ao tronco. Passe a mão pela alça para acomodar o peso no antebraço. Devolva ao solo e troque.|Deixar a esfera tombar e bater no antebraço ou curvar o dorso na saída.
pm152|Comece com os dois pesos apoiados nos antebraços, mãos perto dos ombros e punhos alinhados. Caminhe em passos curtos, mantendo o tronco ereto e a carga simétrica.|Abrir demais os cotovelos ou jogar a pelve para a frente.
pm153|Sustente os halteres junto aos ombros. Agache com os pés apoiados e suba empurrando o chão. Continue a subida estendendo os braços acima da cabeça e desça os pesos aos ombros com controle.|Arquear a lombar para terminar a pressão ou perder a base na transição.
pm154|Use halteres de base plana que não rolem e afaste os pés. Faça uma flexão entre as duas pegadas. No alto, reme um peso até a lateral do tronco, devolva ao chão e repita com o outro braço.|Usar pesos instáveis ou rodar o quadril para levantar o halter.
pm155|Sustente uma extremidade do halter com as duas mãos junto ao peito. Dê um passo lateral, leve o quadril para trás e dobre a perna do lado que avançou. Empurre o chão e volte ao centro. Troque de lado.|Deixar o peso afastar do peito ou virar o joelho para dentro.
pm156|Parta com os halteres junto às coxas. Recue um pé e dobre os joelhos enquanto flexiona os cotovelos. Baixe os pesos ao voltar à posição inicial e alterne as pernas.|Balançar os halteres para recuperar o equilíbrio ou levar o joelho de trás ao chão com impacto.
pm157|Fixe o elástico à frente em apoio seguro. Comece com os braços estendidos e uma ponta em cada mão. Agache levando os cotovelos para trás, depois levante devolvendo a faixa aos poucos.|Encolher os ombros ou deixar a faixa puxar o peso do corpo até a ponta dos pés.
pm158|Apoie a bola entre a região lombar e uma parede firme. Avance os pés e dobre os joelhos para descer enquanto a bola rola pelas costas. Empurre o chão para subir.|Descer até perder o apoio da bola ou aproximar os joelhos um do outro.
pm159|De costas para um banco firme, apoie o joelho de trás no chão e o peito do pé no banco. Plante o outro pé à frente. Contraia de leve o glúteo de trás e erga o tronco até sentir tensão suave na coxa. Troque.|Empurrar o quadril além do confortável ou arquear as costas para ficar ereto.
pm160|Deite com o quadril perto da borda e a cabeça apoiada. Abrace uma perna dobrada e deixe a outra coxa descer lentamente além da borda. Mantenha a lombar confortável. Alterne as pernas.|Soltar as duas pernas ao mesmo tempo ou deslizar para fora do banco.
pm161|Ao lado do banco firme, leve um calcanhar ao apoio com os dedos voltados para cima. Dobre aos poucos a perna de base, levando o quadril para trás, até sentir o lado interno da outra coxa. Repita do outro lado.|Torcer o tronco em direção ao banco ou travar com força o joelho estendido.
pm162|Sente e cruze um tornozelo sobre a coxa oposta, acima do joelho. Alongue a coluna e incline o peito à frente a partir do quadril até sentir o glúteo. Desfaça o cruzamento e troque de lado.|Empurrar o joelho cruzado para baixo ou arredondar as costas para descer mais.
pm163|Confira a ancoragem. Com os braços longos e os pés apoiados, dobre o quadril para trás e deixe o peito descer entre os braços. Mantenha uma tração leve e volte aproximando o quadril.|Relaxar o tronco sobre as alças ou elevar os ombros até as orelhas.
pm164|Fique de costas para a ancoragem segura com um pé à frente. Abra os braços em uma altura confortável e transfira parte do peso para a frente. Retorne pela força das pernas e alterne a base.|Avançar até perder o controle dos ombros ou exagerar a curva lombar.
pm165|Sente com as pernas à frente. Passe o centro da faixa pela parte larga dos pés. Traga os dedos em direção às canelas puxando as pontas de leve. Mantenha a coluna longa e solte aos poucos.|Posicionar a faixa na ponta dos dedos onde pode escapar ou puxar com trancos.
pm166|Com os pés firmes e afastados, apoie as costas no centro da bola. Role devagar sobre ela, elevando o quadril e levando os braços ao lado da cabeça. Retorne com ajuda dos pés. Use só uma amplitude estável.|Deixar a cabeça cair para trás ou afastar os pés a ponto de perder o equilíbrio.
pm167|Coloque o rolo atravessado sob a parte alta das costas, abaixo do pescoço. Mantenha os joelhos dobrados e apoie os pés. Abra os braços em cruz, respire e sustente onde sentir tensão leve no peito.|Apoiar o rolo na cervical ou empurrar os braços à força contra o chão.
pm168|Segure uma ponta do bastão atrás da cabeça com o cotovelo apontado para cima. Alcance a outra ponta por baixo, atrás do tronco. Guie o bastão levemente para baixo e depois troque as mãos.|Inclinar o pescoço ou puxar bruscamente com a mão inferior.
pm169|Fixe um banco e uma caixa baixa à frente, com espaço para os pés. Sente, plante os pés e leve os braços para trás. Salte com as duas pernas e pouse com os pés inteiros na caixa. Amorteça, estabilize e desça um pé por vez.|Usar uma caixa alta demais ou aterrissar só na borda.
pm170|Use caixa baixa e estável. Equilibre-se em um pé, dobre um pouco quadril e joelho e salte para o centro da caixa. Aterrisse no mesmo pé com o joelho solto. Estabilize antes de descer em passos. Alterne a perna.|Pousar com o joelho voltado para dentro ou saltar para trás ao descer.
pm171|Parta de uma caixa baixa. Dê um passo para sair, toque o chão com os dois pés e flexione quadris e joelhos. Impulsione-se para cima e amorteça a segunda aterrissagem até ficar estável.|Saltar para longe da caixa ou travar os joelhos no contato com o chão.
pm172|Libere e confira a área atrás de você. Com bola própria para lançar e pés afastados, dobre quadris e joelhos. Estenda as pernas e conduza a bola para cima, soltando-a por cima da cabeça para trás. Termine equilibrado.|Olhar para trás durante o lançamento ou arquear a coluna no lugar de estender os quadris.
pm173|Ajoelhe de frente para uma parede resistente com a área livre. Segure uma bola de rebote junto ao peito e faça um passe rápido com as duas mãos. Receba flexionando os cotovelos e mantenha a pelve sobre os joelhos.|Projetar o quadril para trás ou tentar agarrar a bola com os cotovelos travados.
pm174|Com a zona de lançamento livre, leve a bola leve ao lado do quadril. Flexione as pernas, salte girando o corpo para o alvo lateral e solte a bola com as duas mãos. Amorteça a volta ao chão nos dois pés. Inverta o sentido.|Deixar os pés presos enquanto o tronco gira ou cair sem flexionar os joelhos.
pm175|Só avance se já controla a flexão com saída das mãos. Em piso aderente, baixe o peito, empurre com força e bata uma palma no ar. Reabra as mãos sob os ombros e receba o peso dobrando os cotovelos.|Tentar bater a palma sem tempo para reposicionar as mãos ou cair com braços rígidos.
pm176|Em pista livre, impulsione o chão com uma perna e avance o joelho oposto, alternando o braço. Aterrisse com o joelho flexionado e transfira o impulso para a passada seguinte. Reduza a distância para finalizar.|Esticar a perna muito à frente para ganhar distância e frear com o calcanhar.
pm177|Apoie os antebraços na bola e mantenha os pés afastados no chão. Em linha dos ombros aos calcanhares, trace círculos pequenos movendo os antebraços sobre a bola. Troque o sentido.|Deixar o abdômen cair ou balançar o quadril para ajudar o giro.
pm178|Apoie joelhos no chão e antebraços na bola. Mantendo o abdômen firme, deixe a bola avançar e o corpo inclinar a partir dos joelhos. Volte antes de perder o alinhamento da lombar.|Empurrar a bola para longe demais e deixar a barriga cair.
pm179|Deite de costas segurando uma bola leve entre os pés. Aproxime pernas e braços, elevando os ombros. Pegue a bola com as mãos e abaixe os membros até onde a lombar permanece estável. Na volta, devolva aos pés.|Soltar a bola antes da troca de apoio ou baixar as pernas até arquear a lombar.
pm180|Teste as fitas e apoie nelas os pés na mesma altura. Com as mãos sob os ombros, aproxime os dois joelhos de um cotovelo. Estenda as pernas pelo centro e repita na diagonal oposta.|Arredondar demais os ombros ou balançar para embalar as pernas.
pm181|A partir da prancha com os pés nas alças, empurre o chão e suba o quadril formando um V invertido. Mantenha as pernas alongadas e os ombros próximos da linha das mãos. Volte devagar.|Dobrar os joelhos para encurtar o movimento ou soltar o quadril na descida.
pm182|Ajoelhe de lado para a faixa presa na altura do peito. Com as duas mãos no centro, estenda os braços e resista ao giro do tronco. Recolha as mãos e troque o lado da ancoragem.|Inclinar o corpo para compensar a tração ou deixar a pelve girar.
pm183|Deite com a faixa ancorada atrás da cabeça e quadris e joelhos dobrados. Tracione as pontas para cima do peito enquanto estende uma perna sem perder o apoio lombar. Recolha e alterne.|Baixar o calcanhar além do que consegue controlar ou deixar a faixa levar os braços de uma vez.
pm184|Comece em prancha alta com os pés afastados. Com uma mão, alcance um halter de base plana do outro lado e arraste-o junto ao solo para o seu lado. Reapoie a mão e inverta.|Girar a pelve junto com a carga ou cruzar o halter sobre os dedos do apoio.
pm185|Fique de lado para a polia baixa e segure a alça com as duas mãos perto do quadril. Estenda as pernas e gire o tronco conduzindo a alça até o lado oposto, acima do ombro. Controle a volta e inverta.|Puxar só pelos braços ou forçar a rotação com os joelhos travados.
pm186|Com os joelhos dobrados e pés apoiados, segure uma bola leve sobre o peito. Eleve o tronco com controle e lance para um parceiro preparado ou uma área livre. Volte ao chão antes da próxima repetição.|Lançar sem verificar o destino ou deixar o corpo cair na volta.
pm187|Segure um halter ao lado de uma coxa. Mantendo a pelve nivelada, incline o tronco na direção do peso em amplitude pequena. Volte ao centro sem impulso. Repita do outro lado.|Rodar o peito para a frente ou projetar o quadril para o lado.
pm188|Ajoelhe diante do banco e apoie a parte de trás do braço sobre o rolo, com o cotovelo dobrado. Transfira pouco peso e desloque o tronco devagar para percorrer o músculo. Troque de braço.|Passar sobre a ponta do cotovelo ou insistir em dor ou formigamento.
pm189|Coloque o rolo em uma superfície firme e estável à frente. Apoie a parte da frente do braço estendido e ajuste a pressão com a mão livre. Desloque-se poucos centímetros no ventre muscular e troque de braço.|Comprimir a dobra do cotovelo ou a axila em vez da parte muscular.
pm190|Ajoelhe diante do rolo e apoie nele a face interna do antebraço. Distribua o peso entre a outra mão e os joelhos. Deslize devagar pela parte muscular entre punho e cotovelo. Repita do outro lado.|Pressionar as articulações ou continuar se houver dormência.
pm191|De pé, mantenha os halteres próximos à frente das coxas e os joelhos levemente dobrados. Leve o quadril para trás e deslize os pesos junto às pernas. Pare ao sentir tensão na parte de trás das coxas e estenda o quadril para voltar.|Buscar o chão arredondando as costas ou empurrar os pesos para longe das pernas.
pm192|Equilibre-se em um pé com um halter em cada mão. Incline o tronco a partir do quadril enquanto a outra perna se estende para trás. Mantenha a pelve nivelada e retorne pelo pé de apoio. Troque de perna.|Girar o quadril para abrir a perna elevada ou travar o joelho de base.
pm193|Deite com os pés apoiados. Estabilize o halter na dobra do quadril com as duas mãos e use proteção se precisar. Eleve a pelve apertando os glúteos até alinhar ombros, quadris e joelhos. Abaixe devagar.|Empurrar a carga sobre o abdômen ou estender a coluna para subir mais.
pm194|Apoie todo o pé da frente em plataforma baixa e firme. Recue o outro pé e mantenha os pesos ao lado do corpo. Dobre os dois joelhos e suba pressionando a plataforma sem deslocar a base. Troque.|Usar um apoio instável ou levantar o calcanhar da frente para ganhar profundidade.
pm195|Comece com um halter em cada mão. Dê um passo para o lado e leve o quadril para trás, dobrando a perna que recebeu o peso. Deixe os halteres descerem ao lado da perna sem encostar no joelho. Volte e alterne.|Arrastar o pé de apoio ou balançar os pesos para voltar ao centro.
pm196|Em piso firme, segure o halter do lado da perna de base e suspenda o outro pé. Eleve o calcanhar mantendo o peso distribuído na frente do pé. Desça devagar até o chão e troque de lado.|Deixar o tornozelo virar para fora ou usar o balanço do outro pé para subir.
pm197|Deite com a cabeça e as costas apoiadas no banco e os pés firmes. Mantenha as palmas frente a frente. Empurre os pesos acima do peito e desça com os cotovelos próximos ao tronco, sem perder o alinhamento dos punhos.|Girar as mãos durante a descida ou abrir os cotovelos até a linha dos ombros.
pm198|Trave o banco em declive leve, fixe as pernas e peça ajuda para receber e devolver os halteres. Desça os pesos perto da parte inferior do peito. Empurre para cima com os punhos alinhados aos cotovelos.|Começar sem fixar as pernas ou conduzir os pesos na direção do pescoço.
pm199|Deite no banco e encoste dois halteres estáveis sobre o centro do peito. Pressione um contra o outro durante toda a subida. Desça com os cotovelos próximos ao tronco mantendo o contato.|Perder o contato entre os pesos ou dobrar os punhos para dentro.
pm200|Com as pernas fixas no banco declinado e ajuda para posicionar os pesos, comece com os halteres acima do peito. Abra os braços em arco mantendo os cotovelos pouco dobrados. Volte pelo mesmo caminho em amplitude confortável.|Abaixar os cotovelos além do controle do ombro ou virar o movimento em supino.
pm201|Comece com os pesos à frente das coxas. Conduza os cotovelos para os lados e para cima, mantendo os halteres próximos ao tronco. Pare antes de os cotovelos passarem dos ombros e desça com controle.|Forçar a subida até o queixo ou dobrar os punhos para levantar mais.
pm202|Deite o peito no encosto inclinado e deixe os braços pendentes. Com pesos leves, eleve os braços na diagonal formando um Y com o tronco. Pause com o pescoço longo e retorne devagar.|Encolher os ombros ou levantar o peito do encosto para ganhar altura.
pm203|Sente com as costas apoiadas no encosto inclinado e os braços pendendo ao lado do corpo. Mantenha as palmas à frente e flexione os cotovelos. Retorne sem deslocar os braços para a frente.|Projetar os ombros ou balançar os cotovelos ao iniciar a subida.
pm204|Com os braços ao lado do corpo e as palmas voltadas para dentro, leve um halter na diagonal em direção ao ombro oposto. Mantenha o cotovelo perto das costelas, baixe e alterne.|Girar o tronco para encontrar o peso ou deixar o cotovelo avançar em excesso.
pm205|Erga um halter leve com uma mão. Mantenha o braço ao lado da cabeça e dobre o cotovelo levando a carga para trás sem tocar a nuca. Estenda o cotovelo e repita com o outro braço.|Abrir o cotovelo para o lado ou empinar as costelas ao estender o braço.
pm206|Posicione o kettlebell entre os pés. Leve o quadril para trás, dobre os joelhos e agarre a alça com as duas mãos. Pressione o chão e estenda joelhos e quadris juntos. Devolva a base do peso ao chão devagar.|Puxar a carga com a lombar arredondada ou inclinar o tronco para trás no alto.
pm207|Apoie um joelho no chão e o pé oposto à frente. Segure o peso junto ao ombro do lado ajoelhado com o punho reto. Eleve a mão acima do ombro e abaixe até a posição inicial. Troque o braço e o joelho.|Inclinar o tronco para o lado oposto à carga ou abrir demais o cotovelo.
pm208|Apoie o peito em banco inclinado e deixe os braços penderem em direção ao chão. Com as palmas à frente, dobre os cotovelos e aproxime os halteres dos ombros. Mantenha os braços verticais ao descer.|Levantar o peito do apoio ou levar os cotovelos para trás como em uma remada.
pm209|Ajuste o assento para apoiar a parte de trás dos braços na almofada. Flexione os cotovelos trazendo os halteres para cima sem tirar os braços do apoio. Desça até perto da extensão com controle.|Deixar os pesos caírem no fim da descida ou afastar os cotovelos da almofada.
pm210|Mantenha um halter em cada ombro e os pés firmes. Estenda um braço acima da cabeça enquanto o outro peso permanece perto do ombro. Traga o primeiro de volta e só então troque de lado.|Inclinar o tronco para ajudar a subida ou deixar o peso parado cair.
pm211|Deixe os braços ligeiramente à frente da linha lateral do corpo com os polegares apontando para cima. Eleve os halteres nesse plano até a altura confortável dos ombros e desça sem impulso.|Girar os polegares para baixo ou encolher os ombros no alto.
pm212|Deite de lado e apoie o cotovelo de cima contra o tronco, dobrado em ângulo reto. Segure um peso leve e gire o antebraço para cima sem afastar o cotovelo. Desça aos poucos e troque de lado.|Rolar o tronco para trás ou abrir o cotovelo para ampliar a rotação.
pm213|Apoie o peito no banco inclinado com os braços pendentes. Eleve os halteres para os lados, mantendo leve flexão dos cotovelos. Pare com os braços perto da linha do tronco e retorne devagar.|Transformar a abertura em remada ou forçar a cabeça para trás.
pm214|Deite de lado com o tronco estável. Parta com o halter junto à coxa de cima e eleve o braço em arco lateral até perto da vertical. Controle a descida e repita depois do outro lado.|Balançar o tronco para iniciar o arco ou travar o cotovelo com força.
pm215|Deite com joelhos dobrados e pés apoiados. Segure o kettlebell pela alça com a base estável sobre a dobra do quadril, protegendo a região se preciso. Eleve a pelve contraindo os glúteos e desça com controle.|Deixar o peso rolar sobre o abdômen ou buscar altura arqueando as costas.
pm216|Segure as laterais da alça perto do peito. Dê um passo para trás e flexione os joelhos com o pé da frente inteiro no chão. Empurre o solo com a perna da frente para voltar. Alterne os lados.|Deixar o peso afastar do peito ou cruzar o pé ao recuar.
pm217|Deite com um kettlebell por mão apoiado na parte externa de cada antebraço. Com as pernas dobradas e os punhos alinhados, empurre os pesos para cima. Desça até tocar de leve os braços no chão.|Deixar os pesos baterem no antebraço ou soltar os cotovelos contra o piso.
pm218|De frente para uma ancoragem firme, segure as alças com as palmas para cima e incline o corpo em linha para trás. Flexione os cotovelos trazendo as mãos para perto da testa. Estenda os braços aos poucos.|Baixar os cotovelos para remar ou empurrar o quadril à frente.
pm219|De costas para a ancoragem firme, apoie o peso nas alças e incline o corpo em linha. Dobre os cotovelos até as mãos chegarem perto da testa. Empurre as alças para se afastar estendendo só os cotovelos.|Deixar os cotovelos abrirem ou arquear a lombar para vencer a resistência.
pm220|Deite de costas e encaixe os calcanhares nas fitas firmes e alinhadas. Eleve o quadril e puxe os calcanhares na direção dos glúteos. Estenda as pernas mantendo a pelve elevada e depois abaixe o quadril.|Deixar a pelve cair a cada extensão ou puxar mais com uma perna.
pm221|Agache com os calcanhares apoiados. Ao se levantar, fique estável sobre um pé, eleve o joelho oposto e estenda a perna à frente sem travá-la. Recolha o pé e repita o agachamento antes de trocar a perna.|Chutar antes de recuperar o equilíbrio ou jogar o tronco para trás.
pm222|Marche no lugar. Ao elevar um joelho, toque-o com a mão do lado oposto. Volte a apoiar o pé e repita do outro lado em ritmo contínuo.|Curvar o pescoço e as costas para encontrar o joelho em vez de levantar a coxa.
pm223|Marque o centro e seis direções no piso. Alterne os pés em passos diagonais à frente, laterais e diagonais atrás, sempre voltando ao centro antes de mudar de direção. Mantenha um pé no chão.|Afastar tanto a marca que o pé de base se solta ou o joelho desvia para dentro.
pm224|Coloque dois cones com espaço para fazer as curvas. Contorne um, atravesse a região central e contorne o outro no sentido oposto. Faça curvas com passos curtos e desacelere para encerrar.|Tentar virar sobre um único pé fixo ou estreitar as curvas além do controle.
pm225|Depois de dominar o salto simples, eleve um pouco mais o corpo mantendo os pés próximos. Acelere os punhos para passar a corda duas vezes sob os pés no mesmo salto. Aterrisse suavemente e recupere o ritmo.|Dobrar os joelhos em direção ao peito ou abrir os cotovelos para compensar a velocidade da corda.
pm226|Em base firme com os joelhos soltos, segure uma ponta da corda ancorada em cada mão. Desloque as duas mãos juntas de um lado para o outro, fazendo a onda percorrer as cordas na horizontal.|Girar os joelhos ou deslocar o corpo inteiro em vez de conduzir as ondas pelos braços.
pm227|Segure uma ponta da corda ancorada em cada mão. Ao dar um passo para trás e dobrar as pernas, conduza as duas pontas de cima para baixo. Volte à base recuperando as cordas e alterne a perna que recua.|Perder a tensão da corda ou deixar o joelho da frente cair para dentro ao bater.
pm228|Marque um quadrado no piso e inicie dentro dele. Pise para fora com um pé de cada vez e volte para dentro na mesma ordem, com contatos leves. Inverta o pé que inicia a sequência.|Pular com os dois pés ao mesmo tempo ou alongar as passadas a ponto de perder o ritmo.
pm229|Em saltos baixos, abra pernas e braços para os lados. No salto seguinte, cruze os pés e os braços à frente do peito. Amorteça cada contato e alterne qual lado passa à frente.|Travar os joelhos ao aterrissar ou cruzar os pés tanto que os tornozelos se chocam.
pm230|Marche de frente elevando um joelho de cada vez. Estenda o braço oposto em um soco à frente sem travar o cotovelo e mantenha a outra mão perto do rosto. Recolha o braço e troque os lados.|Inclinar o corpo sobre o pé de apoio ou arremessar o punho sem controlar a extensão.
pm231|Dê um passo curto para a frente, transfira parte do peso e devolva o apoio à perna de trás. Volte os pés à base e repita iniciando com o pé oposto. Acompanhe com os braços.|Fazer uma passada funda demais ou arrastar o pé na volta.
pm232|Confira o espaço e marque quatro cantos no chão. Vá para a frente, desloque-se para o lado, recue em passos curtos e feche o quadrado lateralmente sem virar o corpo. Alterne o sentido.|Cruzar os pés nas laterais ou recuar rapidamente sem saber onde termina o trajeto.
pm233|Agache na amplitude confortável, com os pés inteiros no chão e as mãos próximas aos tornozelos. Eleve o quadril estendendo os joelhos aos poucos sem puxar os pés. Volte à cócoras e repita.|Forçar os joelhos para trás ou usar os braços para empurrar o tronco além do confortável.
pm234|Equilibre-se em um pé e eleve o outro joelho dobrado à frente. Abra a coxa para o lado, traga-a novamente ao centro e abaixe o pé. Faça do outro lado e use apoio firme se precisar.|Rodar todo o tronco com a coxa ou inclinar a pelve para levantar o joelho.
pm235|Avance um pé e flexione os joelhos. Estenda o braço do lado da perna de trás acima da cabeça e incline o tronco para o lado da perna da frente. Volte ao centro antes de sair da passada. Alterne.|Rodar o peito em direção ao chão ou deixar o joelho da frente ceder para dentro.
pm236|Sente em 90/90 com as pernas dobradas e um joelho à frente. Transfira o apoio para os joelhos de modo confortável e eleve o quadril até se ajoelhar. Desça com controle e mude de lado. Use as mãos para auxiliar se necessário.|Girar sobre os joelhos presos ao chão ou ganhar impulso com a lombar.
pm237|Em meio-ajoelhado, aponte o pé da frente levemente para fora. Desloque o peso para a frente e para o lado acompanhando a direção dos dedos com o joelho. Recue sem tirar o calcanhar do solo. Troque.|Deixar o arco do pé desabar ou empurrar o joelho com as mãos.
pm238|Apoie joelhos e mãos no chão. Com os cotovelos alongados, leve os ombros para a frente, para cima, para trás e para baixo em círculos pequenos. Inverta o sentido e respire de modo contínuo.|Fazer o círculo dobrando os cotovelos ou movimentando a lombar.
pm239|Deite de bruços com o olhar no chão e os braços junto ao tronco. Eleve levemente as mãos e descreva um arco amplo pelos lados até perto da cabeça. Retorne sem forçar os ombros.|Levantar o queixo e o peito para conseguir levar os braços mais longe.
pm240|Deite de bruços, dobre um joelho e aponte a perna para cima. Mantenha a coxa no chão e mova o pé para dentro, na direção da outra perna. Volte ao centro sem girar a pelve e alterne.|Levantar a frente do quadril ou desviar o joelho para o lado.
pm241|Deite com quadris e joelhos dobrados, coxas verticais e canelas paralelas ao chão. Estenda um joelho levando o pé para cima sem deslocar a coxa. Dobre-o de novo e alterne a perna.|Baixar a coxa junto com o pé ou insistir em estender o joelho sob dor.
pm242|Apoie as mãos na parede para se equilibrar. Suba na ponta dos pés, volte à planta inteira e transfira o peso aos calcanhares para levantar a frente dos pés. Retorne pelo centro com controle.|Deixar os pés tombarem para as bordas ou puxar o corpo com os braços.
pm243|Descalço, apoie calcanhares e a base dos dedos no chão. Levante os quatro dedos menores mantendo o dedão baixo. Depois apoie os menores e levante apenas o dedão. Treine um pé por vez se necessário.|Rodar o tornozelo para tirar os dedos do chão ou encolher os dedos que devem ficar apoiados.
pm244|Sem calçado, mantenha no chão o calcanhar e as bases do primeiro e do quinto dedos. Aproxime suavemente a parte da frente do pé do calcanhar, elevando o arco por dentro. Relaxe com os dedos longos.|Enrolar os dedos no chão ou deixar o peso cair sobre a borda externa do pé.
pm245|Sente com a coluna longa e os ombros soltos. Com o queixo nivelado, vire o rosto devagar até uma amplitude confortável. Retorne ao centro e repita para o outro lado.|Erguer o queixo, rodar os ombros ou forçar o fim do giro com a mão.
pm246|Deite com os joelhos flexionados e os pés apoiados. Solte o ar enquanto roda a pelve para aproximar a lombar do chão. Inspire e retorne à curvatura confortável mantendo o quadril no solo.|Apertar os pés contra o chão para elevar o quadril em ponte.
pm247|Fixe uma ponta da barra na base. De frente para a outra ponta, dobre quadris e joelhos e segure-a com as duas mãos. Estenda as pernas e guie a ponta até um ombro. Desça pelo mesmo arco e alterne o lado.|Puxar só com as costas ou deixar a barra bater no ombro.
pm248|Com a barra ancorada, segure a ponta junto ao ombro e recue o pé desse lado. Gire quadril e tórax juntos e pressione a barra para a frente e para cima. Permita o giro do pé de trás, volte com controle e troque o lado.|Prender o pé de trás enquanto torce o joelho ou arquear a lombar no final.
pm249|Confira a fixação da barra. Segure a ponta com as duas mãos à frente do peito. Agache com os pés firmes e, ao estender as pernas, empurre a ponta em diagonal para cima. Traga-a ao peito antes de descer de novo.|Deixar o tronco cair sobre a barra ou terminar a pressão com as costelas projetadas à frente.
pm250|Apoie a ponta da barra presa à base junto a um ombro. Dê um passo atrás com a perna do mesmo lado e desça na passada. Volte ao apoio inicial, pressione a ponta em diagonal para cima e traga-a ao ombro. Troque de lado.|Perder o equilíbrio no retorno e empurrar a carga antes de estabilizar os pés.
pm251|Com a barra fixada, pés afastados e as duas mãos na ponta livre, conduza-a de um lado ao outro em arco à frente do corpo. Gire pelos quadris acompanhando o movimento com os pés. Desacelere antes de inverter.|Fazer o arco torcendo apenas a lombar ou largar o peso na descida.
pm252|Use carga leve e área livre. Segure a alça com o fundo do kettlebell para cima, à frente de um ombro. Alinhe punho e antebraço e dê passos curtos. Pare, abaixe em segurança e troque a mão.|Dobrar o punho ou continuar andando quando o peso começa a virar.
pm253|Afaste os pés e segure o kettlebell junto ao peito. Desloque o quadril para trás e para um lado, dobrando o joelho desse lado e alongando a outra perna. Empurre o chão para voltar ao centro e alterne.|Tirar o calcanhar do lado que flexiona ou deixar o joelho afundar para dentro.
pm254|Ajoelhe em superfície confortável e mantenha o kettlebell próximo ao peito. Leve o quadril na direção dos calcanhares até onde os joelhos tolerarem. Estenda o quadril até alinhar ombros, quadris e joelhos.|Compensar o retorno com extensão da lombar ou forçar a flexão dos joelhos.
pm255|Com o halter ao lado de uma mão, apoie mãos e pontas dos pés e suspenda os joelhos alguns centímetros. Alcance o halter com a mão oposta, arraste-o sob o tronco e recoloque a mão no chão. Inverta o lado.|Elevar demais o quadril ou girar o peito para acompanhar a carga.
pm256|Use banco baixo e estável. Com os halteres nos ombros, apoie todo um pé no banco e suba. Estabilize os dois pés e pressione os pesos acima da cabeça. Volte aos ombros antes de descer. Alterne a perna que inicia.|Usar a perna de trás como trampolim ou iniciar a descida com os pesos ainda no alto.
pm257|Com orientação e carga leve, segure o halter no chão entre os pés. Estenda quadris e joelhos e conduza o peso junto ao corpo até estabilizá-lo acima do ombro. Desça pelo ombro, dobre as pernas para devolver o halter ao chão e troque a mão.|Afastar o peso em um arco longo ou recebê-lo atrás da cabeça sem controle.
pm258|Com os pés afastados, dobre as pernas e pegue a bola ao lado de um dos pés. Estenda as pernas e acompanhe com os quadris o trajeto diagonal até o ombro oposto. Desça com as duas mãos na bola. Repita no outro sentido.|Rodar apenas a lombar ou prender os joelhos enquanto o corpo gira.
pm259|Em dupla, fiquem frente a frente e combinem a direção do passo. Desloquem-se juntos para o lado sem cruzar os pés. Ao estabilizar, passem uma bola leve à altura do peito. Amorteçam a recepção e repitam para o outro lado.|Lançar em direção ao rosto ou passar antes que a outra pessoa esteja pronta.
pm260|Prenda o centro da corda e segure uma ponta em cada mão. Agache, mantenha a altura do quadril e mova os braços alternadamente para cima e para baixo. Ajuste a distância para que as ondas alcancem a base.|Subir e descer a cada onda ou encolher os ombros ao aumentar o ritmo.
pm261|Confira a ancoragem e deixe o caminho livre atrás. Segure a corda à frente com as duas mãos. Recue em passos curtos enquanto puxa os cotovelos para perto das costelas e tensiona a corda. Retorne devagar sem perder o apoio.|Enrolar a corda nas mãos ou jogar o tronco para trás quando a corda estica.
pm262|De frente para a fixação, mantenha as fitas tensionadas. Tire um pé do chão e leve a perna livre para a frente enquanto agacha sobre a outra. Empurre o chão para subir, usando as fitas para equilibrar. Alterne os lados.|Pendurar o peso nos braços ou deixar o joelho de apoio desviar para dentro.
pm263|Segure as alças à frente e incline o corpo alinhado para trás. Afaste e eleve os braços quase estendidos até desenhar um Y, trazendo o corpo para perto da vertical. Desça devagar mantendo a tensão.|Dobrar os cotovelos como na remada ou avançar o quadril antes do tronco.
pm264|Prenda o trenó ao cinto de tração e confira o fecho. De costas para a carga, tire a folga da fita, incline o corpo a partir dos tornozelos e avance em passos firmes. Balance os braços em oposição às pernas e pare aos poucos.|Dar um tranco com a fita frouxa ou dobrar o tronco pela cintura.
pm265|Apoie joelhos e antebraços sobre superfície confortável. Afaste os joelhos aos poucos e deixe os pés alinhados atrás deles. Leve o quadril para trás até sentir tensão leve na face interna das coxas. Respire e volte devagar.|Abrir os joelhos à força ou aprofundar a posição apesar de pressão nas articulações.
pm266|Segure um apoio firme e cruze o tornozelo sobre a coxa oposta, acima do joelho. Flexione a perna de apoio e leve o quadril para trás, mantendo o peito aberto. Volte devagar e troque as pernas.|Pressionar o joelho cruzado para baixo ou arredondar a coluna para descer mais.
pm267|Cruze um pé à frente do outro com os joelhos destravados. Incline o tronco a partir dos quadris, deixando os braços soltos, até alongar a parte de trás da coxa. Volte com controle e inverta o cruzamento.|Travar os joelhos ou quicar o tronco para alcançar os pés.
pm268|De joelhos em superfície macia, apoie a base dos dedos no chão com os calcanhares elevados. Leve o quadril lentamente em direção aos calcanhares até uma tensão leve sob os pés. Use as mãos como apoio se preciso. Retire o peso antes de soltar os dedos.|Sentar de uma vez sobre os calcanhares ou insistir com dor nas articulações dos dedos.
pm269|Sente com as pernas abertas em V confortável e os dois lados do quadril apoiados. Deslize uma mão pela perna desse lado e estenda o outro braço em arco sobre a cabeça. Volte ao centro e alterne.|Rodar o peito para o chão ou levantar o lado oposto do quadril.
pm270|Em pé, mantenha uma mão em um apoio firme. Dobre o joelho do lado livre e segure o tornozelo com a mão do mesmo lado. Aproxime o calcanhar do glúteo sem puxar com força. Mantenha os joelhos alinhados. Solte devagar e troque de lado.|Arquear as costas ou levar o joelho para a frente para alcançar o pé.
pm271|Sente com a coluna longa e os ombros soltos. Vire o rosto levemente para um lado e direcione o queixo à axila desse lado. Mantenha o ombro oposto baixo e respire. Retorne ao centro e repita do outro lado.|Puxar a cabeça com a mão ou continuar a inclinação ao sentir tontura ou dor.
pm272|Dê um passo à frente e eleve o calcanhar de trás. Mantenha a pelve voltada à frente e encaixe-a suavemente. Flexione o joelho da frente e avance a pelve até sentir alongar a frente do quadril de trás. Retorne e troque.|Arquear as costas ou girar a pelve em vez de avançar o quadril.
pm273|Distribua barreiras baixas e flexíveis em piso firme, com espaço para pousar. Salte com os dois pés sobre uma de cada vez e amorteça flexionando tornozelos, joelhos e quadris. Retome o equilíbrio antes do próximo salto.|Escolher obstáculos altos ou distantes a ponto de aterrissar sem controle.
pm274|Marque duas direções a 90 graus. Flexione as pernas, salte com os dois pés e gire o corpo inteiro no ar. Pouse com joelhos e pontas dos pés na nova direção. Estabilize antes de saltar de volta.|Iniciar o giro com os pés presos ao solo ou terminar a rotação depois do pouso.
pm275|Marque uma cruz no piso. Com os pés próximos, salte do centro para a frente e volte. Repita para a lateral, para trás e para o outro lado, retornando ao centro entre os saltos. Mantenha altura e distância confortáveis.|Cruzar os pés durante a troca de direção ou endurecer as pernas ao tocar o chão.
pm276|Reserve espaço livre para três saltos curtos à frente. Leve o quadril para trás, balance os braços e impulsione os dois pés juntos. Absorva cada pouso com as pernas flexionadas, recupere o equilíbrio e complete três impulsos. Estabilize o último.|Buscar distância antes de dominar a aterrissagem ou deixar os joelhos caírem para dentro.
pm277|Apoie-se em um pé e escolha uma distância curta. Salte à frente e pouse com os dois pés, amortecendo. Após estabilizar e verificar o espaço atrás, faça um salto curto de volta com os dois pés. Alterne a perna de saída.|Tentar voltar sem estabilizar ou forçar a distância no salto para trás.
pm278|Em área livre e com altura suficiente, faça uma corrida curta e controlada. Junte os apoios, flexione os joelhos e use o balanço dos braços para saltar para cima. Pouse nos dois pés com flexão suave e estabilize.|Correr rápido demais para converter a aproximação em impulso vertical ou cair com as pernas rígidas.
pm279|Sobre um pé, deixe o joelho destravado e a outra perna livre. Faça saltitos baixos no mesmo ponto, impulsionando pelo tornozelo. Amorteça cada contato em silêncio, pare antes de perder o alinhamento e troque a perna.|Aumentar a altura com grandes flexões do joelho ou cair na borda do pé.
pm280|Use uma barra com anilhas circulares iguais e presas. De joelhos, segure a barra à frente e role-a devagar afastando ombros e quadris dos joelhos. Vá apenas até onde sustenta o abdômen e volte sem deixar a lombar ceder.|Projetar primeiro o quadril para trás na volta ou perder a posição da coluna ao avançar.
pm281|Em barra fixa segura, sustente o peso com as duas mãos e mantenha os ombros ativos. Flexione os joelhos e leve-os juntos em diagonal para um lado do tronco. Desça sem embalar e repita para o outro lado.|Usar balanço das pernas para ganhar altura ou soltar os ombros a cada descida.
pm282|De lado, apoie o antebraço no chão sob o ombro e a parte interna da coxa de cima perto do joelho em banco firme. Pressione o banco para elevar o quadril e aproxime a perna de baixo. Desça com controle e troque o apoio.|Concentrar a pressão na articulação do joelho ou rodar o tronco para o chão.
pm283|Com os pés nas alças de suspensão, apoie os antebraços no chão e alinhe ombros, quadris e tornozelos. Leve o corpo em bloco para trás alguns centímetros e retorne sobre os cotovelos com controle.|Deixar o abdômen descer quando os ombros recuam ou dobrar o quadril para voltar.
pm284|Em prancha alta com pés afastados, deixe o kettlebell ao lado do tronco. Alcance a alça com a mão oposta, arraste a base até o outro lado e volte a apoiar a mão. Estabilize antes de trocar de braço.|Abrir o quadril para o lado ou levantar o kettlebell em direção ao abdômen.
pm285|Comece de lado com o cotovelo sob o ombro e a lateral dos pés sobre a bola estabilizada. Eleve o quadril até alinhar o corpo e segure sem deixar a bola escapar. Abaixe devagar e troque o lado. Use auxílio para entrar e sair da posição.|Deixar a bola rolar ao elevar o quadril ou perder o alinhamento do ombro de apoio.
pm286|De lado para a polia à altura do peito, segure a alça com as duas mãos. Dê um passo lateral para longe do aparelho e estenda os braços sem girar o tronco. Recolha as mãos, retorne à base e troque o lado.|Seguir o cabo com os ombros ou cruzar os pés no deslocamento.
pm287|Ajoelhe de lado para a polia alta. Segure a alça junto ao ombro mais próximo da torre. Incline o tronco para o lado oposto aproximando as costelas do quadril e volte devagar. Inverta o lado.|Puxar a alça com o braço ou deslocar a pelve para aumentar a inclinação.
pm288|Deite com a cabeça na parte alta do banco e firme as mãos nos apoios. Comece com os joelhos dobrados. Ao soltar o ar, enrole a pelve aproximando os joelhos do peito até tirar o quadril do banco. Desenrole sem soltar o apoio.|Embalançar as pernas ou transferir o peso para a nuca.
pm289|Deite e aproxime a lombar do solo. Eleve as pernas e os ombros, mantendo os braços próximos das orelhas. Balance um pouco para a frente e para trás como uma unidade. Dobre os joelhos se precisar reduzir a alavanca.|Chutar para ganhar balanço ou deixar a lombar arquear quando os pés descem.
pm290|Descalço e com apoio estável, coloque uma bola pequena sob a planta de um pé. Transfira pouco peso e role a bola devagar entre a base dos dedos e a parte da frente do calcanhar. Faça uma pausa e troque o pé.|Colocar todo o peso na bola ou pressionar pontos que causem dor aguda ou dormência.
pm291|Coloque a bola entre a parede e a parte muscular do peito, abaixo da clavícula e longe da axila. Relaxe o braço e dobre levemente os joelhos para a bola percorrer uma área pequena. Ajuste a pressão afastando o tronco e troque de lado.|Pressionar ossos, axila ou região mamária. Continuar se houver formigamento.
pm292|De costas para a parede, apoie uma bolinha na região muscular de um glúteo, longe da coluna e de saliências ósseas. Flexione um pouco os joelhos e volte, mantendo pressão confortável. Troque de lado.|Insistir sobre um ponto que provoca dor irradiada ou dormência na perna.
pm293|Entre no centro da barra hexagonal e alinhe os pés com as alças. Dobre quadris e joelhos, segure as duas alças na mesma altura e firme o tronco. Empurre o chão até ficar em pé e devolva a barra ao solo de forma nivelada.|Elevar um lado antes do outro ou jogar os ombros para trás ao finalizar.
pm294|Apoie as anilhas em blocos firmes de mesma altura, com a barra próxima das canelas. Leve o quadril para trás e segure a barra por fora das pernas. Estenda quadris e joelhos mantendo a barra perto do corpo e desça até os dois blocos.|Usar apoios instáveis ou bater a carga nos blocos para aproveitar o rebote.
pm295|Com carga leve e travas de segurança ajustadas, acomode a barra sobre a parte alta das costas. Destrave os joelhos e leve o quadril para trás para inclinar o tronco. Pare com a coluna estável e estenda o quadril para voltar.|Apoiar a barra sobre as vértebras do pescoço ou arredondar as costas para descer mais.
pm296|Apoie as escápulas em banco estável e segure a barra acolchoada na dobra do quadril. Com um pé firme e a outra perna suspensa, eleve a pelve até alinhar tronco e coxa de apoio. Desça sem rodar o quadril e troque o pé.|Deixar a barra inclinar para o lado livre ou completar o movimento estendendo a lombar.
pm297|Posicione uma caixa estável logo atrás e ajuste as travas do suporte. Com a barra na parte alta das costas, flexione os joelhos e leve o quadril para trás até tocar a caixa suavemente. Mantenha a tensão e pressione os pés para subir.|Desabar sobre a caixa ou balançar o tronco para iniciar a subida.
pm298|Retire uma barra leve de um suporte adequado com a carga apoiada nas dobras dos cotovelos. Mantenha os antebraços elevados e a barra perto do tronco. Agache entre os quadris e suba com os dois pés firmes. Use proteção se necessário.|Afastar a carga do peito, relaxar o abdômen ou manter a pressão se surgir dormência.
pm299|Com orientação, use uma barra leve e espaço livre. Estabilize a barra acima da cabeça com pegada ampla e braços estendidos. Desça até onde mantém a barra sobre o meio dos pés e suba sem perder o alinhamento.|Forçar a profundidade deixando a barra avançar, os cotovelos dobrar ou os calcanhares subir.
pm300|Apoie a barra na parte alta das costas. Recue um pé e flexione os dois joelhos, aproximando o de trás do chão. Empurre o chão com o pé da frente para recuperar a base e alterne a perna que recua.|Cruzar o pé de trás com o da frente ou inclinar a barra para um lado durante a passada.
pm301|Prenda os pés no banco declinado e ajuste as barras de segurança com ajuda de um auxiliar. Firme as escápulas e receba a barra acima dos ombros. Desça em direção à parte inferior do peito e empurre até estender os braços. Recoloque a barra antes de soltar os pés.|Quicar a barra no tórax ou tentar sentar ainda segurando a carga.
pm302|Deite no chão com os pés apoiados. Use suporte baixo com travas ou ajuda para receber e devolver a barra. Comece com a carga acima dos ombros. Desça até os braços tocarem o chão de leve, faça uma pausa e pressione para cima.|Bater os cotovelos no chão ou erguer o quadril para vencer a pausa.
pm303|Confira a base da barra e a posição da alça. Com um pé de cada lado da barra, flexione os joelhos, leve o quadril para trás e segure a alça com as duas mãos. Puxe em direção às costelas e desça até alongar os braços.|Endireitar o tronco a cada puxada ou aproximar a anilha do rosto.
pm304|Segure a barra com as palmas para a frente em pé. Incline o tronco pelo quadril e mantenha os joelhos levemente flexionados. Leve os cotovelos para trás e puxe a barra até a parte inferior do abdômen. Estenda os braços sem mudar a inclinação.|Dar impulso com o quadril ou dobrar os punhos em vez de conduzir os cotovelos.
pm305|Apoie o peito em banco inclinado com os pés firmes. Deixe os braços pendentes e segure a barra com as palmas voltadas para a frente. Dobre os cotovelos sem tirar o peito do apoio. Desça a barra devagar.|Levar os cotovelos para trás ou levantar o tórax para aproximar a barra dos ombros.
pm306|Em pé, segure a barra em frente às coxas com as palmas para a frente. Flexione os cotovelos levando-os para trás para conduzir a barra junto ao tronco. Desça pela mesma linha até estender os braços com controle.|Projetar os cotovelos para a frente ou inclinar o tronco para impulsionar a barra.
pm307|De costas para a polia baixa, segure as pontas da corda entre as pernas e avance até o cabo ficar tenso. Leve o quadril para trás com os joelhos destravados. Empurre os pés no chão e estenda os quadris até ficar em pé, mantendo os braços longos.|Puxar a corda com os braços ou jogar a lombar para trás no final.
pm308|Fique de lado para a polia baixa e prenda a tornozeleira na perna mais distante. Use apoio para equilíbrio. Afaste a perna do aparelho, mantendo o joelho e o pé voltados à frente. Retorne devagar sem soltar a tensão e troque o lado.|Inclinar o tronco ou elevar a lateral da pelve para aumentar a abertura.
pm309|Prenda a tornozeleira à perna mais próxima da polia baixa. Segure o apoio e comece com a perna um pouco afastada. Traga-a para a linha central, passando à frente da perna de apoio se for confortável. Retorne sem rodar a pelve e troque de lado.|Girar a ponta do pé para conduzir a carga ou deixar as placas baterem na volta.
pm310|De frente para a polia baixa, fixe a tornozeleira e segure um apoio estável. Com a coxa alinhada ao tronco, flexione o joelho levando o calcanhar para trás. Estenda a perna devagar sem deixar o cabo afrouxar. Alterne.|Avançar o joelho ou balançar o quadril para mover a carga.
pm311|Segure o puxador da polia baixa com as duas mãos e recue até criar tensão. Apoie os pés inteiros, flexione joelhos e quadris e leve o quadril para trás. Mantenha a distância das mãos ao peito enquanto empurra o chão para subir.|Transformar a volta em uma remada ou deixar a polia puxar o corpo para a frente.
pm312|Ajuste o encosto e mantenha a pelve apoiada. Posicione um pé inteiro na plataforma e o outro no descanso fixo. Empurre sem travar o joelho. Retorne até antes de a pelve se mover. Troque a perna com a carga em repouso.|Rodar a pelve, deixar o joelho cair para dentro ou apoiar o pé livre na parte móvel.
pm313|Ajuste a trava de segurança e acomode as costas e os ombros nos apoios. Com os pés inteiros na plataforma, solte a trava conforme o aparelho e desça acompanhando o arco do pêndulo. Empurre a plataforma para subir e trave antes de sair.|Perder o contato das costas com o apoio ou usar o fim do curso para dar impulso.
pm314|Ajuste o encosto sob as escápulas e a almofada sobre a dobra do quadril. Firme os pés e eleve a pelve até alinhar tronco e coxas. Abaixe a carga com controle e acione a trava antes de sair.|Colocar a almofada sobre o abdômen ou ultrapassar o alinhamento arqueando as costas.
pm315|Com a trava de segurança ajustada, apoie costas e ombros no carrinho do hack e firme a parte da frente dos pés na plataforma. Eleve os calcanhares mantendo os joelhos destravados. Volte somente à amplitude confortável.|Apoiar apenas as pontas dos dedos ou dobrar os joelhos para quicar a carga.
pm316|Ajuste o cinto nos quadris e conecte a carga com o mecanismo travado. Fique com os pés firmes nos dois apoios e as mãos nas alças. Libere a trava, agache entre os apoios e suba empurrando com os pés. Trave antes de soltar o cinto.|Usar os braços para subir ou descentralizar o corpo em relação ao ponto de tração.
pm317|Ajuste o assento para que os pegadores comecem na parte inferior do peito. Mantenha as costas apoiadas e empurre as alças para a frente e um pouco para baixo. Volte até uma abertura confortável dos ombros.|Tirar as costas do encosto ou levar os cotovelos muito atrás do tronco.
pm318|Ajuste a assistência e use os degraus para firmar as mãos nas paralelas. Apoie os joelhos na plataforma móvel com cuidado. Flexione os cotovelos até uma amplitude confortável e pressione as barras para subir. Controle o apoio ao sair.|Deixar a plataforma subir de repente ou afundar os ombros durante a descida.
pm319|Regule o assento e alinhe os cotovelos ao eixo da máquina. Apoie os braços e segure as alças. Estenda os cotovelos contra a resistência, mantendo os punhos alinhados. Dobre de novo sem soltar as placas.|Levantar os braços do apoio ou inclinar o tronco para empurrar as alças.
pm320|Ajuste o banco e encoste os braços nas almofadas laterais, com os cotovelos na linha dos pivôs. Segure as alças com as palmas para cima e dobre os cotovelos sem adiantar os ombros. Desça a carga aos poucos.|Tirar os cotovelos do apoio ou inclinar o tronco para trás a cada repetição.
pm321|Use uma máquina com braços independentes. Sente de frente para o encosto, com o peito apoiado e as alças na altura dos ombros. Mantenha uma alça parada e abra o outro braço em arco até alinhá-lo ao tronco. Volte devagar e troque o braço.|Rodar o tronco para trás ou flexionar muito o cotovelo para transformar a abertura em remada.
pm322|Coloque o banco com a cabeceira próxima da polia baixa. Deitado, segure a barra curta atrás da cabeça dentro de uma amplitude confortável. Leve-a em arco até acima do peito com os cotovelos levemente dobrados. Retorne com controle.|Arquear a lombar para levar os braços mais longe ou dobrar os cotovelos como na extensão de tríceps.
pm323|De lado para a polia baixa, segure a alça com a mão mais distante e deixe o cabo passar atrás do quadril. Com o cotovelo levemente flexionado, eleve o braço lateralmente até uma altura confortável, no máximo a do ombro. Desça devagar e troque.|Encolher o ombro ou inclinar o tronco para iniciar a elevação.
pm324|De frente para a polia baixa, segure uma ponta da corda em cada mão. Conduza os cotovelos para cima e para os lados enquanto separa as pontas. Pare antes de sentir pressão no ombro e desça devagar.|Erguer os cotovelos acima do confortável ou usar um balanço do tronco.
pm325|Apoie um joelho no chão em frente à torre e o outro pé à frente. Segure a alça da polia alta com uma mão. Traga o cotovelo para trás e para baixo na direção das costelas e estenda o braço sem girar o peito. Inverta a base e a mão.|Jogar o tronco para trás ou elevar o ombro na volta.
pm326|Ajuste a polia na altura do cotovelo. De lado, segure a alça com a mão mais distante do aparelho. Mantenha o cotovelo a 90 graus junto ao corpo e gire o antebraço para fora. Volte lentamente em direção ao abdômen e troque de lado.|Afastar o cotovelo da costela ou girar o tronco para abrir a mão mais longe.
pm327|Ajuste a polia na altura do cotovelo e segure a alça com a mão mais próxima da torre. Com o cotovelo dobrado a 90 graus e junto às costelas, gire o antebraço para dentro, em direção ao abdômen. Volte sem perder o controle e troque de lado.|Puxar com o tronco ou deixar o cotovelo se deslocar para trás.
pm328|De costas para a polia baixa, segure a alça e avance um pouco. Mantenha o cotovelo levemente atrás do tronco e a palma voltada à frente. Flexione o cotovelo para aproximar a mão do ombro e desça sem mover o braço. Troque a mão.|Avançar o cotovelo ou esticar demais o ombro para ganhar amplitude.
pm329|Em meio-ajoelhado diante da polia baixa, apoie o antebraço na coxa, com a mão além do joelho e a palma para baixo. Segure o puxador com pouca carga. Eleve o dorso da mão e volte devagar, movendo só o punho. Troque a mão.|Tirar o antebraço da coxa ou compensar dobrando o cotovelo.
pm330|Fique entre duas polias altas e segure as alças com os braços abertos. Mantenha os cotovelos próximos da altura dos ombros e flexione-os, trazendo as mãos para os lados da cabeça. Abra os braços novamente com controle.|Baixar os cotovelos, levar a cabeça à frente ou soltar a carga na volta.
`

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
  'f148 pm111 pm112 pm113',
  'pm114 pm115 pm116',
  'f26 pm118',
  'f33 pm120',
  'f35 pm121',
  'pm002 pm123',
  'pm014 pm124',
  'pm021 pm125',
  'pm023 pm127',
  'pm025 pm130',
  'f108 pm131 pm135',
  'pm030 pm133',
  'f38 pm141 pm143',
  'w63807731 pm146',
  'f52 pm147 pm152',
  'f57 pm148',
  'pm149 pm155',
  'w63765020 pm050 pm150',
  'f122 pm153',
  'f16 pm159',
  'f110 pm160',
  'pm055 pm058 pm161',
  'pm004 pm063 pm162',
  'pm064 pm163',
  'pm056 pm164 pm167',
  'f17 pm165',
  'f40 pm169 pm170',
  'f50 pm173',
  'f44 pm175',
  'f1 pm177 pm184',
  'f65 pm179',
  'f59 pm180 pm181',
  'f70 pm182',
  'f62 pm183',
  'f71 pm185',
  'f120 pm191 pm192 pm206',
  'f82 pm193 pm215',
  'f56 pm194 pm216',
  'pm098 pm195',
  'f96 pm196',
  'f139 pm197 pm198 pm199 pm217',
  'f138 pm200',
  '693 pm201',
  'f131 pm203 pm204 pm208 pm209 pm218',
  '211 pm205 pm219',
  'f90 pm207 pm210',
  'f92 pm211 pm214',
  'f85 pm212',
  'f83 pm213',
  'f95 pm220',
  'f148 pm225',
  'pm114 pm226 pm227 pm260',
  'pm021 pm237',
  'pm140 pm246',
  'f122 pm249',
  'f52 pm252',
  'pm149 pm253',
  'f53 pm256',
  'pm142 pm261',
  'pm037 pm262',
  'f38 pm264',
  'pm055 pm265',
  'pm004 pm266',
  'f12 pm267',
  'f16 pm270',
  'f110 pm272',
  'pm178 pm280',
  'f1 pm282 pm283 pm284 pm285',
  'f70 pm286',
  'pm187 pm287',
  'f66 pm288',
  'f100 pm292',
  'f120 pm293 pm294 pm295 pm307',
  'f82 pm296 pm314',
  'f4 pm297 pm298 pm299 pm311 pm313 pm316',
  'f56 pm300',
  'f139 pm301 pm302 pm317',
  'f57 pm303 pm304 pm325',
  'f131 pm305 pm306 pm320 pm328 pm330',
  'f89 pm308',
  'f84 pm309',
  'f95 pm310',
  'f96 pm315',
  'f147 pm318',
  '211 pm319',
  'f83 pm321',
  '161 pm322',
  'f92 pm323',
  '693 pm324',
  'f85 pm326 pm327',
  'f136 pm329',
]

const specificGroups = [
  'f85 pm212 pm326',
  'f86 pm327',
  'f136 pm329',
  'f100 pm292',
  'f23 pm075 pm081 pm282 pm285',
  'f1 pm080 pm177 pm184 pm283 pm284',
  'f66 f68 pm288',
  'f62 pm183',
  'f108 pm131 pm135',
  'f25 f73',
  'f71 pm185',
  'f148 pm011 pm012 pm111 pm112 pm113 pm225',
]

export type LibraryData = {
  interactive?: import('./model.ts').Exercise[]
  source: string
  families: string
  variations: string[]
  specificGroups: string[]
  suspended?: string[]
}
export const libraryData: LibraryData = { source, families, variations, specificGroups }
