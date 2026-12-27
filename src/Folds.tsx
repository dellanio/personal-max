import { requiredSites, sites, type Protocol, type Site, estimate } from './skinfolds'
import type { Measure } from './assessment'
export type FoldForm = {
  count: 0 | 3 | 7
  equation: '' | 'M' | 'F'
  age: string
  mm: Partial<Record<Site, string>>
}
export function initialFolds(protocol?: Protocol): FoldForm {
  return {
    count: protocol?.count || 0,
    equation: protocol?.equation || '',
    age: protocol ? String(protocol.age) : '',
    mm: Object.fromEntries(
      Object.entries(protocol?.mm || {}).map(([k, n]) => [k, String(n).replace('.', ',')]),
    ),
  }
}
export function protocolOf({ count, equation, age, mm }: FoldForm): Protocol | undefined {
  if (!count || !equation || !/^\d{2}$/.test(age)) return
  const values: Protocol['mm'] = {}
  for (const k of requiredSites(count, equation)) {
    const value = mm[k]?.trim()
    if (!value || !/^\d{1,2}([.,]\d)?$/.test(value)) return
    values[k] = Number(value.replace(',', '.'))
  }
  return { count, equation, age: Number(age), mm: values }
}
export function FoldFields({
  form,
  set,
  field,
}: {
  form: FoldForm
  set: (value: FoldForm) => void
  field: (key: Measure) => React.ReactNode
}) {
  const { count, equation, age, mm } = form
  const protocol = protocolOf(form),
    result = protocol && estimate(protocol)
  return (
    <>
      <label className="formLabel">
        Composição corporal
        <select
          value={count}
          onChange={(e) => set({ ...form, count: Number(e.target.value) as FoldForm['count'] })}
        >
          <option value="0">Percentual informado</option>
          <option value="3">Jackson e Pollock · 3 dobras</option>
          <option value="7">Jackson e Pollock · 7 dobras</option>
        </select>
      </label>
      <div className="measureGrid">
        {field('weight')}
        {field('height')}
        {count ? (
          <label className="formLabel">
            Gordura estimada (%)<output>{result ? result.fat.toLocaleString('pt-BR') + ' %' : '—'}</output>
          </label>
        ) : (
          field('fat')
        )}
      </div>
      {count !== 0 && (
        <section className="foldPanel">
          <div className="between wrapTools">
            <h3>Dobras cutâneas</h3>
            <small>Protocolo de {count} pontos</small>
          </div>
          <div className="pair">
            <label className="formLabel">
              Equação
              <select
                value={equation}
                onChange={(e) => set({ ...form, equation: e.target.value as FoldForm['equation'] })}
              >
                <option value="">Selecionar</option>
                <option value="F">Feminina</option>
                <option value="M">Masculina</option>
              </select>
            </label>
            <label className="formLabel">
              Idade na avaliação
              <input
                value={age}
                inputMode="numeric"
                maxLength={2}
                placeholder="18 a 55 anos"
                onChange={(e) => set({ ...form, age: e.target.value })}
              />
            </label>
          </div>
          {equation && (
            <div className="measureGrid">
              {requiredSites(count, equation).map((k) => (
                <label key={k} className="formLabel">
                  {sites[k]} (mm)
                  <input
                    placeholder="—"
                    value={mm[k] || ''}
                    maxLength={4}
                    inputMode="decimal"
                    onChange={(e) => set({ ...form, mm: { ...mm, [k]: e.target.value } })}
                  />
                </label>
              ))}
            </div>
          )}
          {result ? (
            <p className="foldResult">
              Soma de <strong>{result.sum.toLocaleString('pt-BR')} mm</strong> · Densidade de{' '}
              <strong>{result.density.toFixed(4).replace('.', ',')} g/cm³</strong>
            </p>
          ) : (
            <small>
              Escolha a equação, informe a idade de 18 a 55 anos e todas as dobras de 1 a 80 mm, com até uma
              casa decimal. Se o resultado estiver fora do intervalo, confira as medidas.
            </small>
          )}
          <small>
            Estimativa pela equação de Siri. Verifique se o protocolo se aplica à pessoa avaliada.
          </small>
        </section>
      )}
    </>
  )
}
export function FoldSummary({ protocol }: { protocol: Protocol }) {
  const result = estimate(protocol)
  if (!result) return null
  return (
    <details className="foldDetails">
      <summary>Dobras cutâneas · {result.sum.toLocaleString('pt-BR')} mm</summary>
      <p>
        Equação {protocol.equation === 'F' ? 'feminina' : 'masculina'} · {protocol.age} anos ·{' '}
        {result.density.toFixed(4).replace('.', ',')} g/cm³
      </p>
      {requiredSites(protocol.count, protocol.equation).map((k) => (
        <div className="between" key={k}>
          <span>{sites[k]}</span>
          <b>{protocol.mm[k]?.toLocaleString('pt-BR')} mm</b>
        </div>
      ))}
    </details>
  )
}
