import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readWorkbook } from '../src/readWorkbook.ts'
import {
  columns,
  guess,
  makeDrafts,
  materialize,
  restSeconds,
  issues,
  createExercise,
} from '../src/importPlan.ts'
import { catalog } from '../src/catalog.ts'
import { calculate, comparison, type Assessment } from '../src/assessment.ts'
import { stats, validRow } from '../src/model.ts'
import { equipment, type Brief } from '../src/assist.ts'
import { suggest } from '../server/assist.ts'
import { similarities } from '../server/encoder.ts'

test('Importa o movimento exato, mas uma colisão após normalizar exige escolha manual', () => {
  const rows = [
    ['Exercício', 'Séries'],
    ['subida alternada no banco', '2'],
    ['marcha sentada com elevacao de bracos', '3'],
  ]
  const parse = (entries: typeof catalog) =>
    makeDrafts({ name: 'Cardio', rows }, 0, columns(rows[0]), entries)[0].rows
  assert.deepEqual(
    parse(catalog).map((r) => r.exercise),
    ['pm001', 'pm015'],
  )
  const same = { ...catalog.find((e) => e.id === 'pm001')!, id: 'outro', name: 'Subida Alternada no Bânco' }
  assert.equal(parse([...catalog, same])[0].exercise, '')
})

test('Modelo oficial traz dois treinos com cargas, notas e cadência', () => {
  const [t] = readWorkbook('arquivo.XLSX', readFileSync('public/modelo-treinos.xlsx'))
  const drafts = makeDrafts(t, guess(t), columns(t.rows[0]), catalog)
  const { blocks, custom } = materialize(drafts)
  assert.deepEqual(
    blocks.map((b) => b.title),
    ['Peito e tríceps', 'Pernas'],
  )
  assert.equal(custom.length, 0)
  assert.equal(blocks[0].rows[1].load, '7,5')
  assert.equal(blocks[0].rows[0].tempo, '2-1-2')
  assert.equal(blocks[1].rows[0].note, 'Peso corporal')
  assert.ok(blocks.every((b) => b.rows.length === 3 && b.rows.every(validRow)))
  assert.doesNotMatch(JSON.stringify(blocks), /source|line|hint/)
})

test('CSV em português com nota entre aspas, minutos, cabeçalho deslocado e Windows-1252', () => {
  const [t] = readWorkbook(
    't.csv',
    Buffer.from(
      'Antiga\nAtividade;Séries x reps;Peso;Intervalo (min);Obs\nRosca direta;3x10;5,5kg;1,5;"Elevar; segurar"',
      'latin1',
    ),
  )
  const header = guess(t)
  assert.equal(header, 1)
  const [row] = makeDrafts(t, header, columns(t.rows[header]), catalog)[0].rows
  assert.deepEqual(
    [row.exercise, row.sets, row.reps, row.load, row.rest, row.note],
    ['91', '3', '10', '5,5', '90', 'Elevar; segurar'],
  )
  for (const value of ['01:30', '0:01:30', '1m30s', '1 min 30', '90s', '90 seg', '1,5 min'])
    assert.equal(restSeconds(value), '90')
  const [plain] = readWorkbook('t.tsv', Buffer.from('Rosca direta\t10\nRosca direta\t12'))
  const data = makeDrafts(plain, -1, columns(['Exercício', 'Repetições']), catalog)
  assert.equal(data[0].rows.length, 2)
  assert.equal(data[0].rows[0].rest, '60')
})
test('Aproximações exigem revisão e linhas inválidas não chegam ao editor', () => {
  const [t] = readWorkbook(
    't.csv',
    Buffer.from('Exercicio,Series\nRosca diret,5\nOutra atividade,-1\nOutra atividade,4'),
  )
  const drafts = makeDrafts(t, 0, columns(t.rows[0]), catalog)
  const [a, b, c] = drafts[0].rows
  assert.equal(a.exercise, '')
  assert.equal(a.hint, '91')
  assert.ok(issues(b).length === 2)
  assert.throws(() => materialize(drafts))
  a.skip = true
  b.exercise = c.exercise = createExercise
  b.sets = '4'
  const { blocks, custom } = materialize(drafts)
  assert.equal(custom.length, 1)
  assert.equal(blocks[0].rows.length, 2)
  assert.ok(blocks[0].rows.every((r) => r.exercise === custom[0].id))
  assert.throws(() => readWorkbook('t.xlsx', Buffer.from('dados incorretos')))
  assert.throws(() => readWorkbook('t.tsv', Buffer.from('teste\tlado\n'.repeat(501))))
  assert.throws(() => readWorkbook('t.csv', Buffer.from('Exercício,Obs\nNome,"Erro')))
  assert.throws(() => readWorkbook('t.xlsm', Buffer.from('test')))
})
test('Avaliação deriva indicadores só com medidas suficientes e compara pontos percentuais', () => {
  const values = { weight: 80, height: 200, fat: 25, waist: 80, hip: 100 }
  assert.deepEqual(calculate(values), { ...values, bmi: 20, lean: 60, fatKg: 20, ratio: 0.8 })
  assert.deepEqual(calculate({ weight: 70 }), { weight: 70 })
  const a = { values } as Assessment,
    b = { values: { fat: 26, weight: 79 } } as Assessment
  const diff = comparison(a, b)
  assert.equal(diff.find((r) => r.key === 'fat')?.delta, '-1 p.p.')
  assert.equal(diff.find((r) => r.key === 'weight')?.delta, '+1 kg')
  assert.equal(diff.find((r) => r.key === 'bmi')?.delta, '—')
})
test('IA real no processador distingue pedidos, respeita filtros, tempo e catálogo e não inventa carga', async () => {
  const scores = await similarities('Fortalecer o peitoral com supino')
  assert.ok(
    scores[catalog.findIndex((e) => e.id === '73')] > scores[catalog.findIndex((e) => e.id === '622')],
  )
  const q: Brief = {
    prompt: 'Costas e bíceps com ênfase em remada',
    level: 'Intermediário',
    goal: 'Hipertrofia',
    exclude: ['272'],
    minutes: 30,
    variation: 0,
    available: ['Halteres', 'Máquina'],
  }
  const plan = await suggest(q)
  assert.ok(plan && plan.block.rows.length >= 2)
  assert.ok(stats(plan.block).minutes <= 30)
  assert.ok(plan.block.rows.every((r) => validRow(r) && !r.load))
  for (const id of plan.alternatives) {
    const e = catalog.find((e) => e.id === id)!
    assert.ok(
      id !== '272' &&
        ['Halteres', 'Máquina'].includes(e.equipment) &&
        ['Costas', 'Bíceps'].includes(e.muscle),
    )
  }
  assert.equal(
    await suggest({ ...q, available: ['Barra'], prompt: 'Alongamento', goal: 'Alongamento' }),
    undefined,
  )
  const second = await suggest({
    ...q,
    available: [...equipment],
    prompt: '3 exercícios para pernas e glúteos sem agachamento',
  })
  assert.equal(second?.block.rows.length, 3)
  assert.ok(
    second?.alternatives.every((id) => !catalog.find((e) => e.id === id)?.name.startsWith('Agachamento')),
  )
  const home = await suggest({ ...q, available: [...equipment], prompt: 'Corpo inteiro sem equipamentos' })
  assert.ok(home?.block.rows.length)
  assert.ok(
    home?.alternatives.every(
      (id) =>
        catalog.find((e) => e.id === id)?.equipment === 'Peso corporal' && !['194', '475'].includes(id),
    ),
  )
})

test('O assistente usa os novos tipos e respeita os materiais disponíveis', async () => {
  const brief: Brief = {
    goal: 'Cardio',
    level: 'Iniciante',
    prompt: 'Corpo inteiro sem equipamentos',
    available: [...equipment],
    minutes: 30,
    exclude: [],
    variation: 0,
  }
  const entry = (id: string) => catalog.find((e) => e.id === id)!
  const cardio = await suggest(brief)
  assert.ok(cardio?.block.rows.length)
  assert.ok(
    !cardio.alternatives.includes('pm001') &&
      !cardio.alternatives.includes('pm015') &&
      !cardio.alternatives.includes('pm017'),
  )
  assert.ok(cardio.block.rows.every((r) => r.reps.endsWith(' s')))
  assert.ok(
    cardio.alternatives.every(
      (id) =>
        entry(id).kind === 'Cardio' &&
        entry(id).equipment === 'Peso corporal' &&
        !entry(id).name.includes('Burpee'),
    ),
  )
  const core = await suggest({ ...brief, goal: 'Core', prompt: 'Abdômen', available: ['Polia'] })
  assert.ok(core?.alternatives.length)
  assert.ok(core.alternatives.every((id) => entry(id).kind === 'Core' && !entry(id).name.includes('bola')))
  const abdominal = await suggest({
    ...brief,
    goal: 'Força',
    prompt: 'Fortalecer o abdômen somente com elásticos',
    available: ['Elástico'],
  })
  assert.ok(
    abdominal && abdominal.alternatives.includes('pm182') && abdominal.alternatives.includes('pm183'),
  )
  assert.ok(abdominal.alternatives.every((id) => entry(id).muscle === 'Abdômen'))
  for (const [goal, prompt, item] of [
    ['Funcional', 'Treino apenas com kettlebells', 'Kettlebell'],
    ['Força', 'Somente com elásticos', 'Elástico'],
  ] as const) {
    const suggestion = await suggest({ ...brief, goal, prompt, level: 'Intermediário' })
    assert.ok(suggestion?.block.rows.length)
    assert.ok(
      suggestion.alternatives.every(
        (id) =>
          entry(id).equipment === item && entry(id).kind === goal && !entry(id).name.includes('barra'),
      ),
      prompt,
    )
  }
})

test('A montagem iniciante exclui levantamentos complexos mesmo ao pedir kettlebell', async () => {
  const plan = await suggest({
    available: ['Kettlebell'],
    exclude: [],
    goal: 'Funcional',
    level: 'Iniciante',
    minutes: 25,
    variation: 0,
    prompt: 'Condicionamento com kettlebell',
  })
  assert.ok(plan && plan.alternatives.includes('pm054'))
  assert.ok(!plan.alternatives.includes('pm049') && !plan.alternatives.includes('pm050'))
})

test('A montagem distingue corda de pular e corda naval, incluindo nomes no plural', async () => {
  for (const item of ['Corda naval', 'Bastão'])
    assert.ok(
      equipment.some((name: string) => name === item),
      item,
    )
  const q: Brief = {
    goal: 'Cardio',
    level: 'Intermediário',
    available: [...equipment],
    prompt: '',
    exclude: [],
    minutes: 30,
    variation: 0,
  }
  for (const [prompt, material] of [
    ['Somente com corda de pular', 'Corda'],
    ['Apenas corda naval', 'Corda naval'],
    ['Somente com cordas navais', 'Corda naval'],
    ['Só cordas de pular', 'Corda'],
    ['Somente com bastões', 'Bastão'],
  ] as const) {
    const result = await suggest({ ...q, prompt, goal: material === 'Bastão' ? 'Mobilidade' : 'Cardio' })
    assert.ok(result && result.block.rows.length, prompt)
    assert.ok(
      result.alternatives.every((id) => catalog.find((e) => e.id === id)?.equipment === material),
      prompt,
    )
  }
  const none = await suggest({ ...q, prompt: 'Cardio sem corda naval' })
  assert.ok(none && none.alternatives.includes('pm111') && !none.alternatives.includes('pm114'))
  const skip = await suggest({ ...q, prompt: 'Cardio sem corda de pular' })
  assert.ok(skip && skip.alternatives.includes('pm114') && !skip.alternatives.includes('pm111'))
})
test('Um halter sem banco não habilita o supino que precisa do banco', async () => {
  const q: Brief = {
    prompt: 'Peito com halteres',
    goal: 'Hipertrofia',
    level: 'Intermediário',
    minutes: 40,
    variation: 0,
    available: ['Halteres'],
    exclude: [],
  }
  const bench = await suggest({ ...q, available: ['Banco', 'Halteres'] })
  assert.ok(bench?.alternatives.includes('pm197'))
  for (const candidate of [
    q,
    { ...q, prompt: 'Peito sem banco', available: [...equipment] },
    { ...q, prompt: 'Apenas halteres', available: [...equipment] },
  ]) {
    const p = await suggest(candidate)
    assert.ok(p && p.alternatives.length)
    assert.ok(
      !p.alternatives.some((id) =>
        [
          '75',
          '537',
          '238',
          'pm197',
          'pm198',
          'pm199',
          'pm200',
          'pm202',
          'pm203',
          'pm208',
          'pm209',
          'pm213',
        ].includes(id),
      ),
    )
  }
})

test('A montagem reconhece equipamentos, apoios e trabalho em dupla no terceiro lote', async () => {
  const { brief } = await import('../server/schema.ts')
  const q: Brief = {
    goal: 'Funcional',
    level: 'Avançado',
    minutes: 45,
    prompt: 'Corpo inteiro',
    available: [...equipment],
    exclude: [],
    variation: 0,
  }
  assert.ok(brief.safeParse({ ...q, available: ['Bola de massagem'] }).success)
  const all = await suggest(q)
  assert.ok(all?.alternatives.includes('pm256'))
  assert.ok(!all?.alternatives.includes('pm259'))
  assert.ok(!(await suggest({ ...q, goal: 'Alongamento' }))?.alternatives.includes('f112'))
  for (const [id, goal, missing] of [
    ['pm224', 'Cardio', 'Cones'],
    ['pm247', 'Funcional', 'Base para barra'],
    ['pm256', 'Funcional', 'Banco'],
    ['pm293', 'Força', 'Barra hexagonal'],
    ['pm294', 'Força', 'Blocos'],
    ['pm296', 'Força', 'Banco'],
    ['pm297', 'Força', 'Caixa'],
    ['pm303', 'Força', 'Base para barra'],
    ['pm305', 'Força', 'Banco'],
    ['pm322', 'Força', 'Banco'],
  ] as const) {
    assert.ok((await suggest({ ...q, goal }))?.alternatives.includes(id), id)
    const eligible = await suggest({ ...q, goal, available: equipment.filter((item) => item !== missing) })
    assert.ok(eligible && !eligible.alternatives.includes(id), id + ' exige ' + missing)
  }
  const body = await suggest({ ...q, goal: 'Cardio', prompt: 'Sem materiais' })
  assert.ok(body && !body.alternatives.includes('pm224'))
})

test('A tração do trenó depende dos acessórios e a barra fixa não é substituída por uma barra solta', async () => {
  const q: Brief = {
    goal: 'Funcional',
    level: 'Avançado',
    minutes: 45,
    prompt: 'Corpo inteiro',
    available: [...equipment],
    exclude: [],
    variation: 0,
  }
  const sled = await suggest({ ...q, available: ['Trenó'] })
  assert.deepEqual(sled?.alternatives, ['f38'])
  const kit = await suggest(q)
  for (const [id, accessory] of [
    ['pm141', 'Alças de tração'],
    ['pm142', 'Corda de tração'],
    ['pm143', 'Alças de tração'],
    ['pm264', 'Cinto de tração'],
  ] as const) {
    assert.ok(kit?.alternatives.includes(id), id)
    const missing = await suggest({ ...q, available: equipment.filter((x) => x !== accessory) })
    assert.ok(!missing?.alternatives.includes(id), accessory)
  }
  const withoutRope = await suggest({ ...q, prompt: 'Treino de corpo inteiro sem corda de tração' })
  assert.ok(withoutRope && !withoutRope.alternatives.includes('pm142'))
  const hanging = ['pm281', 'w162440159', 'w162440157']
  const free = await suggest({ ...q, goal: 'Core', available: ['Barra'] })
  assert.ok(free && free.alternatives.includes('pm280'))
  for (const id of hanging) assert.ok(!free.alternatives.includes(id), id)
  const fixed = await suggest({ ...q, goal: 'Core', prompt: 'Apenas barra fixa' })
  assert.deepEqual(new Set(fixed?.alternatives), new Set(hanging))
  const novice = await suggest({ ...q, goal: 'Cardio', level: 'Iniciante' })
  assert.ok(novice && !novice.alternatives.includes('pm225'))
})

test('A assistência confere os apoios e o tipo de barra tanto nas escolhas como nas alternativas', async () => {
  const q: Brief = {
    goal: 'Força',
    level: 'Avançado',
    minutes: 60,
    prompt: 'Corpo inteiro',
    available: [...equipment],
    exclude: [],
    variation: 0,
  }
  const all = await suggest(q)
  for (const [support, ids] of [
    ['Banco', ['82', '211', '1138', '1513', '1660', '1690', '1922', '1928', 'f95', 'f135', 'f64']],
    ['Base para barra', ['1304', 'pm303']],
    ['Barra fixa baixa', ['f141']],
    ['Suporte de segurança', ['615', 'pm295', 'pm297', 'pm298', 'pm300', 'pm302']],
  ] as const) {
    const without = await suggest({ ...q, available: equipment.filter((t) => t !== support) })
    for (const id of ids) {
      assert.ok(all?.alternatives.includes(id), id)
      assert.ok(!without?.alternatives.includes(id), id + ' exige ' + support)
      assert.ok(!without?.block.rows.some((row) => row.exercise === id), id)
    }
  }
  for (const [prompt, available, excluded] of [
    ['Peito somente com polia', ['Polia'], ['1660', '1690', '1922']],
    ['Treino apenas com elástico', ['Elástico'], ['f95']],
    ['Treino só com barra', ['Barra'], ['f141', '1304', 'pm298']],
    ['Treino apenas com barra fixa', [...equipment], ['f141']],
  ] as const) {
    const match = await suggest({ ...q, prompt, available: [...available] })
    assert.ok(match?.alternatives.length, prompt)
    for (const id of excluded) assert.ok(!match.alternatives.includes(id), prompt + ' / ' + id)
  }
})

test('Exercícios que pedem uma segunda pessoa só podem ser acrescentados manualmente', async () => {
  const plan = await suggest({
    goal: 'Condicionamento',
    prompt: 'Corpo inteiro',
    level: 'Avançado',
    minutes: 60,
    available: [...equipment],
    exclude: [],
    variation: 0,
  })
  assert.ok(plan)
  for (const id of ['f51', 'pm198', 'pm200', 'pm259', 'pm285', 'pm301']) {
    assert.ok(!plan.alternatives.includes(id), id)
    assert.ok(!plan.block.rows.some((row) => row.exercise === id), id)
  }
})

test('Liberação com bola de massagem gera só opções desse equipamento e usa duração em segundos', async () => {
  const { brief } = await import('../server/schema.ts')
  const q: Brief = {
    goal: 'Liberação',
    level: 'Intermediário',
    prompt: 'Corpo inteiro apenas com bola de massagem',
    minutes: 15,
    available: ['Bola de massagem'],
    exclude: [],
    variation: 0,
  }
  assert.ok(brief.safeParse(q).success)
  for (const available of [q.available, [...equipment]]) {
    const plan = await suggest({ ...q, available })
    assert.ok(plan)
    assert.deepEqual(new Set(plan.alternatives), new Set(['pm290', 'pm291', 'pm292']))
    assert.equal(plan.block.rows.length, 3)
    for (const row of plan.block.rows) assert.deepEqual([row.sets, row.reps, row.rest], ['1', '30 s', '15'])
  }
})

test('O editor de IA só exibe equipamento utilizável na biblioteca carregada', async () => {
  const { equipmentFor, requiredSupports } = await import('../src/assistEquipment.ts')
  const published = catalog.filter((e) => !e.id.startsWith('pm')).map(({ illustrated: _, ...e }) => e)
  const classic = equipmentFor(published)
  for (const item of [
    'Bola de massagem',
    'Corda naval',
    'Bastão',
    'Cones',
    'Cinto de tração',
    'Barra hexagonal',
  ] as const)
    assert.ok(!classic.includes(item), item)
  assert.ok(classic.includes('Barra fixa baixa') && classic.includes('Base para barra'))
  assert.deepEqual(equipmentFor(catalog), [...equipment])
  assert.deepEqual(requiredSupports(published.find((e) => e.id === 'f12')!), ['Elástico'])
  assert.deepEqual(requiredSupports(catalog.find((e) => e.id === 'f12')!), [])
})
