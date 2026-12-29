import { useEffect, useState } from 'react'
import { api, errorMessage, Modal } from './common'
import { paymentStates, type StudentRemoval, type StudentRemovalCheck } from './billingModel'
import { type Student, formatDate } from './model'
import { money } from './management'

type Props = {
  workspace: string
  student: Student
  position: number
  published: boolean
  flush: () => Promise<number>
  close: () => void
  finance: () => void
  remove: (consent?: StudentRemoval) => Promise<void>
}

export function DeleteStudent({
  workspace,
  student,
  position,
  published,
  flush,
  close,
  finance,
  remove,
}: Props) {
  const [check, setCheck] = useState<StudentRemovalCheck>()
  const [accepted, accept] = useState(false)
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (published) return
    const controller = new AbortController()
    const signal = controller.signal
    async function inspect() {
      await flush()
      if (signal.aborted) return
      const result = workspace
        ? await api<StudentRemovalCheck>(
            'billing/' + workspace + '/student-removal/' + student.id,
            undefined,
            'GET',
            signal,
          )
        : { pending: [], confirmation: null, canReview: false }
      if (signal.aborted) return
      if (
        !Array.isArray(result?.pending) ||
        typeof result.canReview !== 'boolean' ||
        (result.pending.length
          ? !/^[a-f0-9]{64}$/.test(result.confirmation ?? '')
          : result.confirmation !== null)
      )
        throw Error('Confira os recebimentos do aluno novamente.')
      setCheck(result)
    }
    inspect().catch((e) => {
      if (!signal.aborted) fail(errorMessage(e))
    })
    return () => controller.abort()
  }, [workspace, student.id, published, attempt])

  async function erase() {
    if (!check || busy || (check.confirmation && !accepted)) return
    lock(true)
    fail('')
    try {
      await remove(
        check.confirmation
          ? {
              student: student.id,
              localOnly: true,
              confirmation: check.confirmation,
            }
          : undefined,
      )
    } catch (e) {
      accept(false)
      setCheck(undefined)
      fail(errorMessage(e))
      retry((n) => n + 1)
    } finally {
      lock(false)
    }
  }

  return (
    <Modal title="Confirmar exclusão" close={() => !busy && close()} cls="studentRemoval">
      <div className="stack">
        <strong>
          Aluno {position} · {student.name}
        </strong>
        {published && (
          <p>Revogue os links ativos no histórico de cada treino antes de excluir este aluno.</p>
        )}
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        {!published &&
          !check &&
          (error ? (
            <button
              className="btn"
              onClick={() => {
                fail('')
                retry((n) => n + 1)
              }}
            >
              Consultar novamente
            </button>
          ) : (
            <p role="status">Conferindo recebimentos…</p>
          ))}
        {check && !published && (
          <>
            <p>
              Excluir este aluno apaga permanentemente suas fichas, restrições, avaliações, cobranças,
              agenda e histórico de treinos.
            </p>
            <p>
              O acesso ao portal e os dados privados desse vínculo também serão removidos, incluindo
              lembretes, planos alimentares e atividades do relógio, se houver.
            </p>
            {check.confirmation && (
              <>
                <div className="notice">
                  <strong>Recebimentos pendentes na Stripe</strong>
                  <ul className="privacyTotals">
                    {check.pending.map((item) => {
                      const bill = student.invoices?.find((i) => i.id === item.invoice)
                      return (
                        <li key={item.invoice}>
                          {bill ? bill.plan + ' · ' + formatDate(bill.due) : 'Cobrança removida'} ·{' '}
                          {money(item.amount)} · {paymentStates[item.status]}
                        </li>
                      )
                    })}
                  </ul>
                  <p>
                    Os links podem continuar aceitando pagamentos na Stripe.{' '}
                    {check.canReview
                      ? 'Confira ou encerre as operações no Financeiro antes de excluir o aluno.'
                      : 'Os recebimentos de teste estão desativados no PersonalMax. Confira as operações diretamente na Stripe antes de excluir o aluno.'}
                  </p>
                </div>
                {check.canReview && (
                  <button className="btn" disabled={busy} onClick={finance}>
                    Conferir no Financeiro
                  </button>
                )}
                <label className="privacyCheck">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={accepted}
                    onChange={(e) => accept(e.target.checked)}
                  />
                  <span>
                    Entendo que a exclusão local não cancela os pagamentos na Stripe e impede a conciliação
                    futura desses pedidos no PersonalMax.
                  </span>
                </label>
              </>
            )}
            <div className="actions">
              <button className="btn" disabled={busy} onClick={close}>
                Cancelar
              </button>
              <button
                className="primary destructive"
                disabled={busy || (!!check.confirmation && !accepted)}
                onClick={erase}
              >
                {busy ? 'Excluindo…' : check.confirmation ? 'Excluir só os dados locais' : 'Excluir'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
