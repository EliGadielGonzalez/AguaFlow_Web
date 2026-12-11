export const WALLETCONNECT_PROJECT_ID: string = (import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ?? '').trim()

export const EVM_CHAIN_ID: number = Number(import.meta.env.VITE_EVM_CHAIN_ID ?? 11155111) || 11155111

// Tipo de cambio de DEMO (no es de mercado): wei por 1 MXN.
// Con 1e12 wei/MXN, $475 MXN = 0.000475 ETH de prueba (red de prueba).
export const WEI_PER_MXN: bigint = (() => {
  try {
    return BigInt(import.meta.env.VITE_TANGEM_WEI_PER_MXN || '1000000000000')
  } catch {
    return 1000000000000n
  }
})()

// Tangem real: requiere un projectId de WalletConnect (cloud.reown.com).
export const TANGEM_LIVE: boolean = WALLETCONNECT_PROJECT_ID.length > 0

// Sandbox explícito para demos sin wallet física. No mueve fondos y nunca debe
// activarse en producción. El backend sigue exigiendo un tx_hash con formato EVM.
export const TANGEM_DEMO: boolean =
  (import.meta.env.VITE_TANGEM_DEMO ?? '').toLowerCase() === 'true'

export const TANGEM_ENABLED: boolean = TANGEM_LIVE || TANGEM_DEMO
