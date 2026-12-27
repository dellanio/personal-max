import { useState, useEffect, useRef } from 'react'
import {
  Building2,
  ArrowRight,
  KeyRound,
  Clock3,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
  ShieldCheck,
  LogOut,
  Trash2,
  Check,
} from 'lucide-react'
import { Avatar, Modal, SearchBox, api, clean, errorMessage } from './common'
import { Form, Field, val } from './Forms'
import { CopyCode } from './Account'
import type { Home, Workspace, Student } from './model'
import { roleNames, roles, type Role, type Studio, type Member, type Grant } from './studios'
import { SharedWorkout } from './SharedWorkout'
import './team.css'

type Props = {
  home: Home
  data: Workspace
  open: (modal: string) => void
  create: () => void
  flush: () => Promise<number>
  refresh: () => Promise<void>
}
type Dialog =
  | { kind: 'name' | 'join' }
  | { kind: 'invite'; member?: Member }
  | { kind: 'remove'; member: Member }
  | { kind: 'code'; email: string; code: string; expires: number }
  | { kind: 'leave'; id: string; name: string }
  | { kind: 'workout'; studio: string; path: string }

const count = (n: number) => (n === 1 ? '1 aluno' : n + ' alunos')
const time = (n: number) => new Date(n).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
export function Team({ home, data, open, create, flush, refresh }: Props) {
  const [team, set] = useState<Studio>(),
    [error, fail] = useState(''),
    [dialog, show] = useState<Dialog>(),
    [busy, lock] = useState(false)
  const run = useRef(0)
  async function load() {
    if (!home.email) return
    const n = ++run.current
    fail('')
    try {
      await flush()
      const [info] = await Promise.all([api<Studio>('studios'), refresh()])
      if (run.current === n) set(info)
    } catch (e) {
      if (run.current === n) fail(errorMessage(e))
    }
  }
  useEffect(() => {
    load()
  }, [])
  useEffect(() => {
    if (dialog || busy) return
    const sync = () => load()
    window.addEventListener('focus', sync)
    return () => window.removeEventListener('focus', sync)
  }, [dialog, busy])
  const close = () => {
    if (!busy) show(undefined)
  }
  async function action(fn: () => Promise<Dialog | void>) {
    lock(true)
    try {
      const next = await fn()
      show(next || undefined)
      await load()
    } finally {
      lock(false)
    }
  }
  const students = data.students
  return (
    <div className="manageBody team">
      <div className="intro between">
        <div>
          <h2>Equipe e estúdios</h2>
          <p>Escolha quem pode consultar, editar ou publicar os treinos de cada aluno.</p>
        </div>
        {home.email && (
          <div className="inline">
            <button className="icon" title="Atualizar equipe" aria-label="Atualizar equipe" onClick={load}>
              <RefreshCw />
            </button>
            <button className="btn" onClick={() => show({ kind: 'join' })}>
              <KeyRound />
              Usar convite
            </button>
          </div>
        )}
      </div>
      {error && (
        <p className="danger notice" role="alert">
          {error}
        </p>
      )}
      {!home.email ? (
        <section className="card teamSetup">
          <span className="studioIcon">
            <Building2 />
          </span>
          <h3>Trabalhe com outros professores</h3>
          <p>
            Crie uma conta para organizar seu estúdio ou entre com o e-mail usado no convite. Cada professor
            tem sua própria senha.
          </p>
          <div className="inline">
            <button className="btn" onClick={() => open('login')}>
              Entrar
            </button>
            <button className="primary" onClick={() => open('register')}>
              Criar conta gratuita
            </button>
          </div>
        </section>
      ) : !team ? (
        !error && <p>Carregando equipe…</p>
      ) : (
        <>
          {team.joined.map((j) => (
            <section key={j.id} className="card studioCard">
              <div className="studioHeading between">
                <div className="inline">
                  <span className="studioIcon">
                    <Building2 />
                  </span>
                  <div>
                    <small>Estúdio compartilhado · {j.trainer}</small>
                    <h3>{j.name}</h3>
                  </div>
                </div>
                <button className="btn" onClick={() => show({ kind: 'leave', id: j.id, name: j.name })}>
                  <LogOut />
                  Sair do estúdio
                </button>
              </div>
              {!j.students.length && <p className="empty">Nenhum aluno atribuído no momento.</p>}
              {j.students.map((s) => (
                <button
                  className="studioRow studentAccess"
                  key={s.id}
                  onClick={() =>
                    show({
                      kind: 'workout',
                      studio: j.name,
                      path: 'studios/joined/' + j.id + '/students/' + s.id,
                    })
                  }
                >
                  <Avatar person={{ name: s.name, photo: '' }} />
                  <span className="stackName">
                    <strong>{s.name}</strong>
                    <small>
                      {s.goal} · {s.level}
                    </small>
                  </span>
                  <span className="teamTag">{roleNames[s.role]}</span>
                  <ArrowRight />
                </button>
              ))}
            </section>
          ))}
          <div className="teamGrid">
            <div className="stack">
              {team.name ? (
                <section className="card studioCard">
                  <div className="studioHeading between">
                    <div className="inline">
                      <span className="studioIcon">
                        <Building2 />
                      </span>
                      <div>
                        <small>Meu estúdio</small>
                        <h3>
                          {team.name}{' '}
                          <button
                            className="icon"
                            title="Renomear estúdio"
                            aria-label="Renomear estúdio"
                            onClick={() => show({ kind: 'name' })}
                          >
                            <Pencil size={15} />
                          </button>
                        </h3>
                      </div>
                    </div>
                    {students.length ? (
                      <button className="primary" onClick={() => show({ kind: 'invite' })}>
                        <UserPlus />
                        Convidar professor
                      </button>
                    ) : (
                      <button className="primary" onClick={create}>
                        <Plus />
                        Cadastrar aluno
                      </button>
                    )}
                  </div>
                  <div className="studioRow">
                    <Avatar person={data.trainer} />
                    <span className="stackName">
                      <strong>{data.trainer.name} (você)</strong>
                      <small>{home.email}</small>
                    </span>
                    <span className="teamTag">Responsável</span>
                  </div>
                  {team.members.map((m) => (
                    <div key={m.id} className="studioRow teacherAccess">
                      {m.name ? (
                        <Avatar person={{ name: m.name, photo: '' }} />
                      ) : (
                        <span className="pendingIcon">
                          <Mail />
                        </span>
                      )}
                      <span className="stackName">
                        <strong>{m.name || m.email}</strong>
                        <small>
                          {m.name
                            ? m.email
                            : m.expires! > Date.now()
                              ? 'Convite até ' + time(m.expires!)
                              : 'Convite vencido'}
                        </small>
                      </span>
                      <span className={'teamTag ' + (m.name ? '' : 'pending')}>
                        {m.name
                          ? count(m.grants.length)
                          : m.expires! > Date.now()
                            ? 'Pendente'
                            : 'Expirado'}
                      </span>
                      <div className="inline">
                        <button
                          className="btn"
                          onClick={() => show({ kind: 'invite', member: m })}
                          disabled={!students.length}
                        >
                          Permissões
                        </button>
                        <button
                          className="icon"
                          aria-label={(m.name ? 'Remover ' : 'Cancelar convite de ') + m.email}
                          title={m.name ? 'Remover professor' : 'Cancelar convite'}
                          onClick={() => show({ kind: 'remove', member: m })}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {!team.members.length && (
                    <div className="empty">
                      <Users />
                      <strong>
                        {students.length
                          ? 'Convide seu primeiro professor'
                          : 'Cadastre um aluno para começar'}
                      </strong>
                      Você escolhe o acesso a cada ficha antes de compartilhar o convite.
                    </div>
                  )}
                </section>
              ) : (
                <section className="card teamSetup">
                  <span className="studioIcon">
                    <Building2 />
                  </span>
                  <h3>Crie seu estúdio</h3>
                  <p>Use os alunos da sua conta e divida a montagem dos treinos com outros professores.</p>
                  <button className="primary" onClick={() => show({ kind: 'name' })}>
                    <Plus />
                    Criar estúdio
                  </button>
                </section>
              )}
              {!!team.activity.length && (
                <section className="card studioCard">
                  <div className="studioHeading inline">
                    <Clock3 />
                    <h3>Atividade recente</h3>
                  </div>
                  {team.activity.map((a, i) => (
                    <div key={i} className="studioRow activity">
                      <p>
                        <strong>{a.name}</strong> {a.action}{' '}
                        <strong>{students.find((s) => s.id === a.student)?.name || 'aluno'}</strong>
                      </p>
                      <small>{time(a.created)}</small>
                    </div>
                  ))}
                </section>
              )}
            </div>
            <aside className="card teamSide">
              <h3 className="inline">
                <ShieldCheck color="var(--deep)" />
                Permissões por aluno
              </h3>
              <dl>
                <dt>Consultar</dt>
                <dd>Ver objetivo, nível e treinos.</dd>
                <dt>Editar</dt>
                <dd>Também montar e salvar treinos no estúdio.</dd>
                <dt>Editar e publicar</dt>
                <dd>Também criar ou atualizar o link do aluno.</dd>
              </dl>
              <p>Contatos, avaliações, fotos privadas e pagamentos ficam restritos ao responsável.</p>
            </aside>
          </div>
        </>
      )}
      {dialog?.kind === 'name' && (
        <Modal title={team?.name ? 'Renomear estúdio' : 'Criar estúdio'} close={close}>
          <Form
            close={close}
            keepOpen
            save={team?.name ? 'Salvar nome' : 'Criar estúdio'}
            submit={(f) =>
              action(async () => {
                await api('studios', { name: val(f, 'name') })
              })
            }
          >
            <Field
              label="Nome do estúdio"
              name="name"
              value={team?.name}
              max={60}
              placeholder="Ex. Estúdio Movimento"
            />
            <p className="notice">
              Este nome aparece para a equipe. A marca nas fichas continua a que você configurou em Minha
              marca.
            </p>
          </Form>
        </Modal>
      )}
      {dialog?.kind === 'join' && (
        <Modal title="Usar convite" close={close}>
          <Form
            close={close}
            keepOpen
            save="Entrar no estúdio"
            submit={(f) =>
              action(async () => {
                await api('studios/join', { code: val(f, 'code') })
              })
            }
          >
            <p>
              Use o convite enviado pelo responsável para <strong>{home.email}</strong>.
            </p>
            <Field label="Código do convite" name="code" max={80} />
          </Form>
        </Modal>
      )}
      {dialog?.kind === 'invite' && (
        <Permissions
          students={students}
          member={dialog.member}
          close={close}
          submit={(email, grants) =>
            action(async () => {
              const m = dialog.member
              if (m) {
                await api('studios/members/' + m.id, { version: m.version, grants }, 'PUT')
                return
              }
              const { code, expires } = await api('studios/invites', { email, grants })
              return { kind: 'code', code, expires, email }
            })
          }
        />
      )}
      {dialog?.kind === 'code' && (
        <Modal title="Convite criado" close={close}>
          <div className="stack">
            <p>
              Compartilhe o código em particular com <strong>{dialog.email}</strong>. O professor deve
              entrar com esse e-mail e escolher Gestão → Equipe → Usar convite.
            </p>
            <CopyCode label="Código do convite" code={dialog.code} />
            <p className="notice">
              Válido até {time(dialog.expires)} para um único uso. O código aparece só agora. Nenhum e-mail
              foi enviado.
            </p>
            <button className="primary" onClick={close}>
              <Check />
              Concluir
            </button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'remove' && (
        <Modal title={dialog.member.name ? 'Remover professor' : 'Cancelar convite'} close={close}>
          <Form
            close={close}
            keepOpen
            save={dialog.member.name ? 'Remover acesso' : 'Confirmar cancelamento'}
            submit={() =>
              action(async () => {
                await api(
                  'studios/members/' + dialog.member.id,
                  { version: dialog.member.version },
                  'DELETE',
                )
              })
            }
          >
            <p>
              {dialog.member.name ? (
                <>
                  {dialog.member.email} perderá o acesso à equipe. As fichas e os links publicados serão
                  mantidos. Para desativar um link, abra o histórico do aluno.
                </>
              ) : (
                <>O código enviado a {dialog.member.email} deixará de funcionar.</>
              )}
            </p>
          </Form>
        </Modal>
      )}
      {dialog?.kind === 'leave' && (
        <Modal title="Sair do estúdio" close={close}>
          <Form
            close={close}
            keepOpen
            save="Confirmar saída"
            submit={() =>
              action(async () => {
                await api('studios/joined/' + dialog.id, {}, 'DELETE')
              })
            }
          >
            <p>
              Você perderá o acesso aos alunos de {dialog.name}. Para voltar, será preciso um novo convite.
            </p>
          </Form>
        </Modal>
      )}
      {dialog?.kind === 'workout' && (
        <SharedWorkout
          studio={dialog.studio}
          path={dialog.path}
          close={() => {
            close()
            load()
          }}
        />
      )}
    </div>
  )
}

function Permissions({
  member,
  students,
  close,
  submit,
}: {
  member?: Member
  students: Student[]
  close: () => void
  submit: (email: string, g: Grant[]) => Promise<void>
}) {
  const [q, search] = useState(''),
    [grants, set] = useState(member?.grants || [])
  const filtered = students.filter((s) => clean(s.name).includes(clean(q)))
  return (
    <Modal title={member ? 'Permissões por aluno' : 'Convidar professor'} close={close} wide>
      <Form
        close={close}
        keepOpen
        save={member ? 'Salvar permissões' : 'Gerar convite'}
        submit={(f) => {
          if (!grants.length)
            throw new Error('Selecione pelo menos um aluno. Para encerrar o acesso, remova o professor.')
          return submit(member?.email || val(f, 'email'), grants)
        }}
      >
        {member ? (
          <strong>{member.email}</strong>
        ) : (
          <Field label="E-mail do professor" name="email" type="email" max={254} />
        )}
        <div className="between">
          <strong>Alunos</strong>
          <small>
            {grants.length} de {students.length} selecionados
          </small>
        </div>
        {students.length > 5 && <SearchBox placeholder="Buscar aluno" value={q} onChange={search} />}
        <div className="permissionList scroll">
          {filtered.map((s) => (
            <div className="between" key={s.id}>
              <span className="inline">
                <Avatar person={s} size={32} />
                <strong>{s.name}</strong>
              </span>
              <select
                value={grants.find((g) => g.student === s.id)?.role || ''}
                aria-label={'Acesso a ' + s.name}
                onChange={(e) => {
                  const role = e.target.value as Role
                  const other = grants.filter((g) => g.student !== s.id)
                  set(role ? [...other, { student: s.id, role }] : other)
                }}
              >
                <option value="">Sem acesso</option>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {roleNames[r]}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {!filtered.length && <p>Nenhum aluno encontrado.</p>}
        </div>
        <p className="notice">
          Somente a opção “Editar e publicar” permite enviar fichas aos alunos. Para encerrar todos os
          acessos, remova o professor da equipe.
        </p>
      </Form>
    </Modal>
  )
}
