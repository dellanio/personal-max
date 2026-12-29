import { useState, useRef, useEffect } from 'react'
import { ScanText } from 'lucide-react'
import type { Table } from './readWorkbook'
import type { PdfSource } from './pdfTable'
import { errorMessage } from './common'
import './ocr.css'
type Props = {
  file: File
  pdf: PdfSource
  resolve: (tables: Table[]) => void
  wait: (busy: boolean) => void
}
export function OcrPanel({ file, pdf, resolve, wait }: Props) {
  const available = pdf.empty.filter((n) => !pdf.scans.some((s) => s.page === n))
  const [selected, pick] = useState(available)
  const [progress, show] = useState('')
  const [message, tell] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(
    () => () => {
      request.current?.abort()
      request.current = null
    },
    [],
  )
  async function start() {
    if (!selected.length || request.current) return
    const job = new AbortController()
    request.current = job
    tell('')
    wait(true)
    show('Preparando leitura local…')
    try {
      const { readPdf } = await import('./readPdf')
      job.signal.throwIfAborted()
      const tables = await readPdf(file, {
        signal: job.signal,
        selected,
        previous: pdf.scans,
        progress: (page, index, total) => show('Lendo página ' + page + ' · ' + index + ' de ' + total),
      })
      if (!job.signal.aborted) resolve(tables)
    } catch (e) {
      if (request.current === job)
        tell(job.signal.aborted ? 'Leitura cancelada. A prévia anterior foi preservada.' : errorMessage(e))
    } finally {
      if (request.current === job) {
        request.current = null
        wait(false)
        show('')
      }
    }
  }
  return (
    <>
      {pdf.scans.length > 0 && (
        <p className="notice" role="status">
          OCR concluído em {pdf.scans.length} {pdf.scans.length === 1 ? 'página' : 'páginas'}. Compare cada
          linha lida com a ficha original antes de adicioná-la.
        </p>
      )}
      {available.length > 0 && (
        <section className="ocrPanel">
          <h3>
            <ScanText size={20} /> Ler páginas digitalizadas
          </h3>
          <p>
            Estas páginas não têm séries reconhecíveis em texto. Escolha quais ler por imagem em português.
            A leitura acontece neste aparelho e pode demorar.
          </p>
          <fieldset disabled={!!progress}>
            <legend>Páginas para OCR</legend>
            {available.map((n) => (
              <label key={n}>
                <input
                  type="checkbox"
                  aria-label={'Ler página ' + n}
                  checked={selected.includes(n)}
                  onChange={(e) =>
                    pick(e.target.checked ? [...selected, n] : selected.filter((i) => i !== n))
                  }
                />
                {n}
              </label>
            ))}
          </fieldset>
          {progress ? (
            <>
              <strong role="status">{progress}</strong>
              <button autoFocus className="btn" onClick={() => request.current?.abort()}>
                Cancelar leitura
              </button>
            </>
          ) : (
            <button
              autoFocus={!!message || !!pdf.scans.length}
              className="btn"
              disabled={!selected.length}
              onClick={start}
            >
              <ScanText size={18} />
              Ler páginas com OCR
            </button>
          )}
          {message && <p role="status">{message}</p>}
        </section>
      )}
    </>
  )
}
