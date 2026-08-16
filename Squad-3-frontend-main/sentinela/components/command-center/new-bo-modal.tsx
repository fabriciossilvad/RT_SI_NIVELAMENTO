'use client'

import { useState } from 'react'
import { FileText, X } from 'lucide-react'

import type { BoStatus, Incident, IncidentSeverity } from '@/lib/types'

interface NewBOModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (incident: Incident) => void
}

const CRIME_TYPES = [
  'Roubo a Transeunte',
  'Furto de Veículo',
  'Roubo a Comércio',
  'Lesão Corporal',
  'Perturbação do Sossego',
  'Tráfico de Entorpecentes',
  'Vias de Fato',
  'Outros',
]

export function NewBOModal({ open, onClose, onSubmit }: NewBOModalProps) {
  const [boNumber, setBoNumber] = useState('BO-2026-089123')
  const [dateTime, setDateTime] = useState('2026-08-15T14:30')
  const [type, setType] = useState(CRIME_TYPES[0])
  const [severity, setSeverity] = useState<IncidentSeverity>('media')
  const [status, setStatus] = useState<BoStatus>('aberto')
  const [address, setAddress] = useState('')
  const [lat, setLat] = useState('-16.6869')
  const [lng, setLng] = useState('-49.2648')
  const [description, setDescription] = useState('')

  if (!open) return null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const now = new Date()
    const incident: Incident = {
      id: boNumber || 'BO-2026-089123',
      type,
      severity,
      position: [Number.parseFloat(lat) || -16.6869, Number.parseFloat(lng) || -49.2648],
      address: address || 'Endereço não informado',
      description: description || 'Sem descrição adicional.',
      timestamp: dateTime ? new Date(dateTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      status,
    }
    onSubmit(incident)
    setAddress('')
    setDescription('')
  }

  return (
    <div className="fixed inset-0 z-[2000] grid place-items-center p-4">
      <div
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-border bg-popover shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary/15 ring-1 ring-primary/30">
              <FileText className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Registro Rápido de B.O.</h2>
              <p className="text-[11px] text-muted-foreground">Ingestão de ocorrência em tempo real</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 px-5 py-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Número do B.O."><input required value={boNumber} onChange={(e) => setBoNumber(e.target.value)} className="w-full rounded-md border border-input bg-secondary/40 px-2.5 py-2 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></Field>
            <Field label="Data e Horário"><input required type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} className="w-full rounded-md border border-input bg-secondary/40 px-2.5 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo de Ocorrência">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-md border border-input bg-secondary/40 px-2.5 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                {CRIME_TYPES.map((t) => (
                  <option key={t} value={t} className="bg-popover">
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Severidade">
              <div className="flex gap-1.5">
                {(['baixa', 'media', 'alta'] as IncidentSeverity[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeverity(s)}
                    className={`flex-1 rounded-md border px-2 py-2 text-xs font-medium capitalize transition-colors ${
                      severity === s
                        ? s === 'alta'
                          ? 'border-incident-high bg-incident-high/15 text-incident-high'
                          : s === 'media'
                            ? 'border-incident-medium bg-incident-medium/15 text-incident-medium'
                            : 'border-incident-low bg-incident-low/15 text-incident-low'
                        : 'border-input bg-secondary/40 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {s === 'alta' ? 'Alta' : s === 'media' ? 'Média' : 'Baixa'}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <Field label="Situação do B.O.">
            <div className="flex gap-1.5">
              {(['aberto', 'fechado'] as BoStatus[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatus(value)}
                  className={`rounded-md border px-3 py-2 text-xs font-medium capitalize ${
                    status === value
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-input bg-secondary/40 text-muted-foreground'
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Endereço">
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Av. Goiás, 1450 - Setor Central"
              className="w-full rounded-md border border-input bg-secondary/40 px-2.5 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus:ring-2 focus:ring-ring"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitude">
              <input
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full rounded-md border border-input bg-secondary/40 px-2.5 py-2 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
            </Field>
            <Field label="Longitude">
              <input
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full rounded-md border border-input bg-secondary/40 px-2.5 py-2 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
            </Field>
          </div>

          <Field label="Descrição">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Relato objetivo da ocorrência..."
              className="w-full resize-none rounded-md border border-input bg-secondary/40 px-2.5 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus:ring-2 focus:ring-ring"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90"
            >
              Registrar e Atualizar Mancha
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  )
}
