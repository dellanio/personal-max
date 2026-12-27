import { block, week, id, newRow, today, type Workspace, type Student } from '../src/model.ts'

const offset = (n: number) => today(new Date(Date.now() + n * 86400000))
const planA = () =>
  block('Peito e tríceps', [
    newRow('73', '4', '10', '40', '90'),
    newRow('537', '3', '12', '14', '60'),
    newRow('238', '3', '12', '10', '60'),
    newRow('1691', '3', '15', '15', '60'),
    newRow('1900', '4', '12', '20', '60'),
    newRow('246', '3', '12', '12', '60'),
  ])
const planB = () =>
  block(
    'Costas e bíceps',
    ['355', '1117', '81', '83', '91', '272'].map((x, i) =>
      newRow(x, '3', '12', ['30', '25', '12', '20', '14', '8'][i]),
    ),
  )
const planC = () =>
  block(
    'Pernas e glúteos',
    ['615', '371', '1706', '365', '294', '622'].map((x, i) =>
      newRow(x, '4', '10', ['30', '90', '8', '25', '40', '15'][i], '90'),
    ),
  )
const basic = () =>
  block(
    'Corpo inteiro',
    ['f4', 'f2', 'f24', 'f3', 'f1'].map((x) => newRow(x, '3', x === 'f1' ? '30s' : '10')),
  )
export function seed(demo: boolean, name = 'Rafael Mendes'): Workspace {
  const samples: [string, number, number, number][] = [
    ['Ana Carvalho', 1, 0, 25],
    ['Bruno Almeida', 2, -1, 20],
    ['Camila Rocha', 8, -2, 3],
    ['Diego Ferreira', 4, 0, 16],
    ['Fernanda Lima', 5, -3, 24],
    ['Gabriel Santos', -1, -2, 5],
    ['Isabela Martins', 14, -1, 14],
    ['Lucas Oliveira', 10, -10, 10],
    ['Patrícia Souza', -1, -8, 0],
    ['Thiago Silva', 7, -1, 25],
    ['Valentina Dias', 11, -2, 6],
    ['Vinícius Melo', 15, -8, 20],
  ]
  const students: Student[] = demo
    ? samples.map(([name, pic, last, expires], i) => ({
        id: id(),
        name,
        photo: pic < 0 ? '' : '/people/' + pic + '.jpg',
        goal: ['Hipertrofia', 'Força', 'Condicionamento'][i % 3],
        level: ['Intermediário', 'Avançado', 'Iniciante'][i % 3],
        last: expires ? offset(last) : '',
        expires: expires ? offset(expires) : '',
        weeks: [
          week(
            !expires
              ? [block()]
              : i % 3 === 2
                ? [basic()]
                : i % 3 === 1
                  ? [planC(), planA()]
                  : [planA(), planB(), planC()],
          ),
        ],
      }))
    : []
  return {
    trainer: { name, photo: demo ? '/people/0.jpg' : '' },
    students,
    templates: [planA(), planB(), planC(), basic()],
    custom: [],
    favorites: [],
  }
}
