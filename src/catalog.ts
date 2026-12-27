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
f1|Prancha isométrica|Abdômen|Peso corporal|core abdominal plank
f2|Flexão de braços|Peito|Peso corporal|apoio push up
f3|Abdominal tradicional|Abdômen|Peso corporal|crunch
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
f23|Prancha lateral|Abdômen|Peso corporal|oblíquos
f24|Escalador|Abdômen|Peso corporal|mountain climber
f25|Giro russo|Abdômen|Peso corporal|russian twist
f26|Bicicleta ergométrica|Corpo inteiro|Máquina|cardio
f29|Flexão aberta|Peito|Peso corporal|pushup`
export const catalog: Exercise[] = source
  .trim()
  .split('\n')
  .map((line) => {
    const [id, name, muscle, equipment, aliases, kind = 'Força'] = line.split('|')
    return {
      id,
      name,
      muscle,
      equipment,
      aliases,
      kind,
      image: '/media/' + id + '.webp',
      video: id.startsWith('f') ? '' : '/media/' + id + '.mp4',
    }
  })
