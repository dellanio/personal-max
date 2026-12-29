import { DomainPanel } from './Domains'
import { useEffect, useState } from 'react'
import {
  Check,
  ImagePlus,
  Play,
  Sun,
  Moon,
  Clock3,
  History,
  Download,
  Dumbbell,
  ChevronDown,
} from 'lucide-react'
import { Avatar, Thumb, upload, errorMessage } from './common'
import { themeColor } from './brand'
import { defaultBrand, type BrandSettings } from './management'
import { catalog } from './catalog'
import type { ManageProps } from './ManageShared'

const palette = ['#ff672f', '#e94263', '#844cff', '#2563eb', '#008c87', '#62ce57', '#cedc35']
export function BrandForm({ data, save, workspace }: ManageProps & { workspace: string }) {
  const [values, update] = useState(data.branding || defaultBrand)
  const [file, setFile] = useState<File>(),
    [url, setUrl] = useState(''),
    [error, alert] = useState(''),
    [busy, setBusy] = useState(false),
    [light, toggle] = useState(false)
  const brand = values.enabled ? values : defaultBrand
  const accent = themeColor(brand.color, !light)
  const logo = brand.enabled ? url || brand.logo : ''
  const person = data.trainer
  useEffect(() => {
    if (!file) {
      setUrl('')
      return
    }
    const src = URL.createObjectURL(file)
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  }, [file])
  function edit(fields: Partial<BrandSettings>) {
    update({ ...values, ...fields })
  }
  return (
    <div className="manageBody">
      <div className="intro">
        <h2>Minha marca</h2>
        <p>Personalize o link, a ficha do aluno e o PDF das próximas publicações.</p>
      </div>
      <div className="brandColumns">
        <form
          className="card brandForm stack"
          onSubmit={async (e) => {
            e.preventDefault()
            if (busy) return
            setBusy(true)
            try {
              alert('')
              const name = values.name.trim()
              if (values.enabled && !name) throw new Error('Informe o nome da marca.')
              if (values.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug))
                throw new Error('Use letras minúsculas, números e hífens entre palavras.')
              const result = file ? await upload(file) : undefined
              const branding = { ...values, name, logo: result?.image || values.logo }
              await save({ ...data, branding }, 'Marca salva para as próximas publicações')
              update(branding)
              setFile(undefined)
            } catch (e) {
              alert(errorMessage(e))
            } finally {
              setBusy(false)
            }
          }}
        >
          <div className="between">
            <div>
              <h3>Usar marca própria</h3>
              <small>Suas preferências ficam salvas ao desativar.</small>
            </div>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-label="Usar marca própria"
              aria-checked={values.enabled}
              onClick={() => edit({ enabled: !values.enabled })}
            >
              <i />
            </button>
          </div>
          <fieldset className="stack" disabled={busy || !values.enabled}>
            <label className="formLabel">
              Nome da marca
              <input
                required
                maxLength={36}
                value={values.name}
                onChange={(e) => edit({ name: e.target.value })}
                placeholder={person.name}
              />
            </label>
            <div className="formLabel">
              Logo
              <label className="upload">
                {logo ? <img className="previewLogo" src={logo} alt="Logo" /> : <ImagePlus />}
                <span className="twoLines">
                  <strong>{logo ? 'Trocar logo' : 'Escolher imagem'}</strong>
                  <small>PNG, WebP ou JPG. Sem logo, usamos sua foto.</small>
                </span>
                <input
                  aria-label="Arquivo de logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const next = e.target.files?.[0]
                    if (next) setFile(next)
                    e.target.value = ''
                  }}
                />
              </label>
              {logo && (
                <button
                  type="button"
                  className="textBtn removeLogo"
                  onClick={() => {
                    setFile(undefined)
                    edit({ logo: '' })
                  }}
                >
                  Remover logo
                </button>
              )}
            </div>
            <div className="formLabel">
              Cor de destaque
              <div className="swatches">
                {palette.map((color) => (
                  <button
                    type="button"
                    key={color}
                    title={color}
                    aria-label={color}
                    aria-pressed={values.color === color}
                    onClick={() => edit({ color })}
                    style={{ background: color, color: themeColor(color, true).ink }}
                  >
                    {values.color === color && <Check size={17} />}
                  </button>
                ))}
                <label>
                  <input
                    type="color"
                    aria-label="Escolher outra cor"
                    value={values.color}
                    onChange={(e) => edit({ color: e.target.value })}
                  />
                  {values.color.toUpperCase()}
                </label>
              </div>
            </div>
            <label className="formLabel">
              Nome no link (opcional)
              <input
                maxLength={32}
                placeholder="minha-marca"
                autoCapitalize="none"
                value={values.slug}
                onChange={(e) => edit({ slug: e.target.value.toLowerCase() })}
              />
              <small>/t/{values.slug ? values.slug + '/' : ''}código-individual</small>
            </label>
            <label className="hideCredit">
              <input
                type="checkbox"
                checked={values.hideCredit}
                onChange={(e) => edit({ hideCredit: e.target.checked })}
              />
              Ocultar “Feito com PersonalMax” no treino e no PDF
            </label>
          </fieldset>
          {error && (
            <p className="danger" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button disabled={busy} className="primary">
              <Check />
              {busy ? 'Salvando…' : 'Salvar marca'}
            </button>
          </div>
        </form>
        <div className="brandPreview card">
          <div className="between">
            <h3>Prévia do aluno</h3>
            <button className="icon" aria-label="Alternar tema da prévia" onClick={() => toggle(!light)}>
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
          <div className={'samplePhone ' + (light ? 'sampleLight' : '')}>
            <div className="sampleHeader inline">
              {logo ? (
                <img className="previewLogo" src={logo} alt="" />
              ) : (
                <Avatar person={person} size={38} />
              )}
              <span className="twoLines">
                <strong>{brand.name || person.name}</strong>
                <small>{brand.name ? person.name : 'Personal trainer'}</small>
              </span>
              <History size={21} />
            </div>
            <div className="sampleMain">
              <b style={{ color: accent.text }}>TREINO A · SEMANA 1</b>
              <h2>Peito e tríceps</h2>
              <div className="inline">
                <Dumbbell size={16} />6 exercícios <Clock3 size={16} />
                40 min
              </div>
              <div className="between">
                <h3>Exercícios</h3>
                <b className="inline" style={{ color: accent.text }}>
                  <Download size={16} />
                  PDF
                </b>
              </div>
              {[catalog[2], catalog[10]].map((e) => (
                <div className="inline sampleRow" key={e.id}>
                  <Thumb e={e} />
                  <div className="twoLines">
                    <strong>{e.name}</strong>
                    <small>3 × 12 · 60s</small>
                  </div>
                  <ChevronDown size={16} />
                </div>
              ))}
              <div className="inline sampleStart" style={{ background: accent.color, color: accent.ink }}>
                <Play size={17} fill="currentColor" />
                Iniciar treino
              </div>
              {!brand.hideCredit && (
                <small>
                  Feito com <b>PersonalMax</b>
                </small>
              )}
            </div>
          </div>
          <p>
            Para atualizar uma ficha já enviada, publique o treino novamente. O link anterior continua
            válido.
          </p>
        </div>
      </div>
      <DomainPanel key={workspace} workspace={workspace} />
    </div>
  )
}
