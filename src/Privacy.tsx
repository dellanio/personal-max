import { useState, useEffect } from 'react'
import {
  Check,
  ShieldCheck,
  Mail,
  Download,
  ChevronRight,
  Trash2,
  MailCheck,
  Users,
  Activity,
  Link2,
  Camera,
  ArrowLeft,
  LockKeyhole,
} from 'lucide-react'
import { api, errorMessage, Modal } from './common'
import { Field, Form, val } from './Forms'
import type { PrivacyInfo } from './privacy'
import type { Student } from './model'
import './privacy.css'

const titles = {
  home: 'Privacidade e dados',
  export: 'Exportar dados',
  verify: 'Confirmar e-mail',
  remove: 'Excluir conta',
  deleted: 'Conta excluída',
}
type Props = {
  workspaceId: string
  students: Student[]
  flush: () => Promise<number>
  close: () => void
  open: (s: string) => void
}
export function Privacy({ workspaceId, students, flush, close, open }: Props) {
  const path = 'privacy/' + workspaceId
  const [info, set] = useState<PrivacyInfo>(),
    [page, go] = useState<keyof typeof titles>('home')
  const [error, fail] = useState(''),
    [busy, lock] = useState(false),
    [status, notify] = useState('')
  const [subject, choose] = useState(''),
    [sent, mark] = useState(false)
  const individual = subject !== '' && subject !== '@account'
  function change(next: keyof typeof titles) {
    fail('')
    notify('')
    go(next)
  }
  async function load() {
    fail('')
    try {
      const revision = await flush()
      const result = await api<PrivacyInfo>(path)
      if (revision !== result.revision)
        throw Error('Seus dados foram atualizados. Recarregue a página e tente novamente.')
      set(result)
    } catch (e) {
      fail(errorMessage(e))
    }
  }
  useEffect(() => {
    load()
  }, [])
  function leave() {
    if (busy) return
    if (page === 'deleted') location.reload()
    else close()
  }
  function back() {
    if (!busy) change('home')
  }
  async function send() {
    lock(true)
    fail('')
    notify('')
    try {
      await api('mail/verify', { workspaceId })
      mark(true)
      notify('Código enviado. Confira a caixa de entrada e o spam.')
    } catch (e) {
      fail(errorMessage(e))
    } finally {
      lock(false)
    }
  }
  async function download(f: FormData) {
    if (!info || !subject) return
    lock(true)
    try {
      const body = {
        current: f.get('current'),
        revision: info.revision,
        scope: individual ? 'student' : 'account',
        student: individual ? subject : undefined,
        photos: f.has('photos'),
        files: f.has('files'),
      }
      const response = await fetch('/api/' + path + '/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Personal-Max': '1' },
        body: JSON.stringify(body),
      }).catch(() => {
        throw Error('Sem conexão. Tente de novo.')
      })
      if (!response.ok)
        throw Error((await response.json().catch(() => ({}))).message || 'Não foi possível exportar.')
      if (!response.headers.get('content-type')?.includes('application/zip'))
        throw Error('Arquivo indisponível.')
      const url = URL.createObjectURL(await response.blob())
      const a = document.createElement('a')
      a.href = url
      a.download =
        'personal-max-' +
        (individual ? 'aluno' : 'conta') +
        '-' +
        new Date().toISOString().slice(0, 10) +
        '.zip'
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60000)
      change('home')
      notify('Download iniciado. Guarde o ZIP em um local protegido.')
    } finally {
      lock(false)
    }
  }
  const counts = info?.impact
  return (
    <Modal title={titles[page]} close={leave} wide cls="privacy">
      <div className="stack">
        {page !== 'home' && page !== 'deleted' && (
          <button className="textBtn privacyBack" disabled={busy} onClick={back}>
            <ArrowLeft size={15} />
            Privacidade e dados
          </button>
        )}
        {error && (
          <p className="danger notice" role="alert">
            {error}
          </p>
        )}
        {status && (
          <p className="privacySuccess inline" role="status">
            <Check size={16} />
            {status}
          </p>
        )}
        {!info && !error && <p>Conferindo seus dados…</p>}
        {info && counts && (
          <>
            {page === 'home' && (
              <>
                <div className="privacyHeader">
                  <span className="privacyIcon">
                    <ShieldCheck size={24} />
                  </span>
                  <div>
                    <strong>{info.email}</strong>
                    <small>{info.verified ? 'E-mail confirmado' : 'E-mail não confirmado'}</small>
                  </div>
                </div>
                <div className="privacyStats">
                  {[
                    [<Users />, counts.students, 'Alunos'],
                    [<Activity />, counts.assessments, 'Avaliações'],
                    [<Camera />, counts.photos, 'Fotos privadas'],
                    [<Link2 />, counts.links, 'Links ativos'],
                  ].map(([icon, value, label]) => (
                    <div key={String(label)}>
                      {icon}
                      <b>{value}</b>
                      <small>{label}</small>
                    </div>
                  ))}
                </div>
                <div className="privacyList">
                  <button
                    onClick={() => {
                      choose('')
                      change('export')
                    }}
                  >
                    <Download />
                    <span>
                      <strong>Exportar dados</strong>
                      <small>Baixe uma cópia da conta ou dos dados de um aluno.</small>
                    </span>
                    <ChevronRight />
                  </button>
                  <button onClick={() => change('verify')}>
                    {info.verified ? <MailCheck /> : <Mail />}
                    <span>
                      <strong>{info.verified ? 'E-mail confirmado' : 'Confirmar e-mail'}</strong>
                      <small>
                        {info.mailEnabled
                          ? 'Use o e-mail confirmado para recuperar a senha.'
                          : 'O envio de e-mails está desativado nesta instalação.'}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                  <button onClick={() => open('security')}>
                    <LockKeyhole />
                    <span>
                      <strong>Segurança da conta</strong>
                      <small>Troque a senha ou gere um novo código de recuperação.</small>
                    </span>
                    <ChevronRight />
                  </button>
                </div>
                <button className="privacyRemove danger" onClick={() => change('remove')}>
                  <Trash2 size={16} />
                  Excluir conta
                </button>
              </>
            )}
            {page === 'verify' && (
              <>
                <div className="privacyHeader">
                  <span className="privacyIcon">
                    <MailCheck />
                  </span>
                  <div>
                    <strong>{info.email}</strong>
                    <small>
                      {info.verified
                        ? 'Confirmado em ' + new Date(info.verified).toLocaleDateString('pt-BR')
                        : 'Este endereço é o mesmo usado para entrar na conta.'}
                    </small>
                  </div>
                </div>
                {!info.mailEnabled ? (
                  <>
                    <p className="notice">
                      O envio de e-mails está desativado nesta instalação. Peça ao administrador para
                      configurar o serviço SMTP. Você pode recuperar o acesso com o código que guardou no
                      cadastro.
                    </p>
                    <button className="btn" onClick={() => open('security')}>
                      Abrir segurança da conta
                    </button>
                  </>
                ) : info.verified ? (
                  <p>
                    Para recuperar o acesso, escolha “Esqueci minha senha” ao entrar e solicite um código
                    por e-mail.
                  </p>
                ) : (
                  <>
                    <p>
                      Enviaremos um código de oito dígitos. Ele vale por 15 minutos e expira após cinco
                      tentativas incorretas.
                    </p>
                    <button disabled={busy} className={sent ? 'textBtn' : 'primary'} onClick={send}>
                      <Mail />
                      {sent ? 'Reenviar código' : 'Enviar código'}
                    </button>
                    <Form
                      close={back}
                      keepOpen
                      save="Confirmar e-mail"
                      submit={async (f) => {
                        lock(true)
                        notify('')
                        fail('')
                        try {
                          const result = await api<{ verified: string }>('mail/verify', {
                            workspaceId,
                            code: val(f, 'code'),
                          })
                          set({ ...info, verified: result.verified })
                          change('home')
                          notify('E-mail confirmado. A recuperação por e-mail está disponível.')
                        } finally {
                          lock(false)
                        }
                      }}
                    >
                      <label className="formLabel">
                        Código de verificação
                        <input
                          name="code"
                          required
                          pattern="[0-9]{8}"
                          maxLength={8}
                          autoComplete="one-time-code"
                          inputMode="numeric"
                          placeholder="8 dígitos"
                        />
                      </label>
                    </Form>
                  </>
                )}
              </>
            )}
            {page === 'export' && (
              <Form close={back} save="Baixar ZIP" submit={download} keepOpen>
                <label className="formLabel">
                  Dados a exportar
                  <select required value={subject} onChange={(e) => choose(e.target.value)}>
                    <option value="" disabled>
                      Selecione um aluno ou a conta inteira
                    </option>
                    <option value="@account">Conta inteira</option>
                    {students.map((s, i) => (
                      <option key={s.id} value={s.id}>
                        {s.name} · aluno {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {!subject
                    ? 'Escolha quais dados incluir na cópia.'
                    : individual
                      ? 'Inclui apenas os dados deste aluno, com cadastro, fichas, restrições, avaliações, cobranças e sessões.'
                      : 'Inclui o perfil, os alunos, as fichas, as restrições, as avaliações, o financeiro, os pedidos de teste, o estado do recebimento, os domínios e os vínculos de equipe.'}
                </p>
                {subject && (
                  <p>
                    O ZIP inclui os horários e o histórico de aulas em agenda.json e as preferências e
                    entregas de avisos em lembretes.json.{' '}
                    {!individual &&
                      'Apenas a conta inteira inclui seus horários em outros estúdios em agenda-professor.json.'}
                  </p>
                )}
                <label className="privacyCheck">
                  <input type="checkbox" name="files" />
                  <span>
                    Incluir mídias enviadas
                    <small>
                      Imagens de perfil e mídias de exercícios
                      {individual ? ' deste aluno.' : ', logotipos e outros arquivos da conta.'}
                    </small>
                  </span>
                </label>
                <label className="privacyCheck">
                  <input type="checkbox" name="photos" />
                  <span>
                    Incluir fotos privadas de evolução
                    <small>Confira a autorização e a finalidade antes de compartilhar.</small>
                  </span>
                </label>
                <p className="notice">
                  O ZIP contém dados pessoais sem criptografia. Proteja o arquivo e confirme a identidade do
                  destinatário. Limite de 96 MB por exportação.
                </p>
                <Field label="Senha atual" name="current" type="password" max={128} />
              </Form>
            )}
            {page === 'remove' && (
              <Form
                close={back}
                keepOpen
                destructive
                save="Excluir definitivamente"
                submit={async (f) => {
                  lock(true)
                  try {
                    await api(
                      path,
                      {
                        current: f.get('current'),
                        email: val(f, 'email'),
                        confirm: f.has('agree'),
                        confirmation: info.confirmation,
                      },
                      'DELETE',
                    )
                    sessionStorage.clear()
                    change('deleted')
                  } finally {
                    lock(false)
                  }
                }}
              >
                <p className="notice danger">
                  A exclusão é permanente. Todos os seus links deixarão de funcionar, todas as sessões serão
                  encerradas e seu estúdio será removido.
                </p>
                <ul className="privacyTotals">
                  <li>
                    {counts.students} alunos e {counts.sessions} sessões de treino
                  </li>
                  <li>
                    {counts.assessments} avaliações e {counts.photos} fotos privadas
                  </li>
                  <li>
                    {counts.lessons} {counts.lessons === 1 ? 'aula' : 'aulas'} da sua agenda, incluindo o
                    histórico
                  </li>
                  <li>
                    {counts.assigned}{' '}
                    {counts.assigned === 1 ? 'aula em aberto atribuída' : 'aulas em aberto atribuídas'} a
                    você em outros estúdios
                  </li>
                  <li>{counts.restrictions} alunos com restrições cadastradas</li>
                  <li>
                    {counts.links} links publicados e {counts.uploads} arquivos enviados
                  </li>
                  <li>
                    {counts.members} professores ou convites e {counts.joined} vínculos externos
                  </li>
                  {counts.portalAccess > 0 && (
                    <li>
                      Acessos e convites do portal ({counts.portalAccess}). Os planos alimentares e dados do
                      relógio vinculados também serão apagados, se houver.
                    </li>
                  )}
                  {(counts.authorizations > 0 || counts.documents > 0) && (
                    <li>
                      Autorizações de alimentação em seu nome ({counts.authorizations}) e PDFs de sua
                      autoria ({counts.documents}). Os alunos perderão o acesso a esses documentos.
                    </li>
                  )}
                  {(counts.payments > 0 || counts.paymentProfiles > 0) && (
                    <li>
                      Pedidos de teste ({counts.payments}) e cadastros para recebimento (
                      {counts.paymentProfiles}). Confira e encerre operações no provedor antes de excluir a
                      conta.
                    </li>
                  )}
                  {counts.domains > 0 && (
                    <li>
                      Registros de domínio ({counts.domains}) e atalhos ({counts.aliases}). Retire também os
                      registros DNS no seu provedor.
                    </li>
                  )}
                </ul>
                <p>
                  Sua agenda e os lembretes dos seus alunos serão apagados, incluindo preferências e
                  inscrições. Os outros estúdios manterão as fichas e o histórico, mas suas aulas em aberto
                  nesses estúdios serão canceladas. Cópias offline, downloads e backups podem permanecer.
                </p>
                <button
                  className="textBtn"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    choose('')
                    change('export')
                  }}
                >
                  Exportar antes de excluir
                </button>
                <Field
                  label={'Digite ' + info.email + ' para confirmar'}
                  name="email"
                  type="email"
                  max={254}
                />
                <Field label="Senha atual" name="current" type="password" max={128} />
                <label className="privacyCheck">
                  <input name="agree" type="checkbox" required />
                  <span>Entendo que não poderei recuperar esta conta.</span>
                </label>
              </Form>
            )}
            {page === 'deleted' && (
              <>
                <p>
                  Sua conta foi excluída. Os links publicados foram desativados e os dispositivos saíram da
                  conta.
                </p>
                <button className="primary" onClick={leave}>
                  Voltar ao início
                </button>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
