import { useState } from 'react'
import { TANGEM_DEMO, TANGEM_ENABLED } from '../tangem/config'
import { payWithTangem } from '../tangem/pay'

interface Props {
  to: string | null
  amountMxn: number
  disabled?: boolean
  onTxHash: (hash: string) => Promise<void> | void
}

type Stage = 'idle' | 'connecting' | 'signing' | 'sent'

export function TangemPayButton({ to, amountMxn, disabled, onTxHash }: Props) {
  const [stage, setStage] = useState<Stage>('idle')
  const [error, setError] = useState<string | null>(null)

  if (!TANGEM_ENABLED || !to) return null

  const busy = stage !== 'idle'
  const label =
    stage === 'connecting' ? 'Conectando wallet…'
    : stage === 'signing' ? 'Firma en tu Tangem…'
    : stage === 'sent' ? 'Enviado'
    : 'Pagar con Tangem'

  async function handleClick() {
    if (busy || !to) return
    setError(null)
    setStage('connecting')
    try {
      const hash = await payWithTangem({ to, amountMxn }, (s) => setStage(s))
      setStage('sent')
      await onTxHash(hash)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar el pago con Tangem.')
      setStage('idle')
    }
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || busy}
        className="w-full rounded-xl border border-[#0A7C7A] py-3 font-semibold text-[#0A7C7A] hover:bg-[#DDF3F1] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {label}
      </button>
      {error && <p className="mt-2 text-sm text-[#A3261B]">{error}</p>}
      <p className="mt-2 text-xs text-ink-subtle">
        {TANGEM_DEMO
          ? 'Sandbox Tangem · no se mueven fondos · se genera un tx_hash de prueba'
          : 'Red de prueba · el monto se convierte con un tipo de cambio de demo'}
      </p>
    </div>
  )
}
