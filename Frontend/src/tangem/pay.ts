import type { Eip1193Provider } from 'ethers'
import {
  EVM_CHAIN_ID,
  TANGEM_DEMO,
  TANGEM_ENABLED,
  TANGEM_LIVE,
  WALLETCONNECT_PROJECT_ID,
  WEI_PER_MXN,
} from './config'

type AppKitInstance = import('@reown/appkit').AppKit
type Network = import('@reown/appkit/networks').AppKitNetwork

let appKitPromise: Promise<{ appKit: AppKitInstance; network: Network }> | null = null

// Carga perezosa: el bundle de WalletConnect solo se descarga al usar el botón.
function getAppKit() {
  if (!appKitPromise) {
    appKitPromise = (async () => {
      const [{ createAppKit }, { EthersAdapter }, networks] = await Promise.all([
        import('@reown/appkit'),
        import('@reown/appkit-adapter-ethers'),
        import('@reown/appkit/networks'),
      ])
      const all = [networks.sepolia, networks.polygonAmoy, networks.baseSepolia] as Network[]
      const network = all.find((n) => Number(n.id) === EVM_CHAIN_ID) ?? networks.sepolia
      const origin = window.location.origin
      const appKit = createAppKit({
        adapters: [new EthersAdapter()],
        networks: [network, ...all.filter((n) => n !== network)] as [Network, ...Network[]],
        defaultNetwork: network,
        projectId: WALLETCONNECT_PROJECT_ID,
        metadata: {
          name: 'AguaFlow',
          description: 'Agua potable en pipa, con pago opcional desde tu wallet Tangem',
          url: origin,
          icons: [origin + '/brand/aguaflow-gota-color-claro.svg'],
        },
        features: { email: false, socials: false, onramp: false, swaps: false, send: false },
        // featuredWalletIds: [...] -> agregar el ID de Tangem del explorador de WalletConnect
        // (https://walletguide.walletconnect.network) cuando se confirme; se omite por no tenerlo verificado.
      })
      return { appKit, network }
    })().catch((e) => {
      appKitPromise = null
      throw e
    })
  }
  return appKitPromise
}

function waitForConnection(appKit: AppKitInstance): Promise<void> {
  return new Promise((resolve, reject) => {
    let opened = false
    const unsubAcc = appKit.subscribeAccount((a) => {
      if (a.isConnected) done(resolve)
    })
    const unsubState = appKit.subscribeState((s) => {
      if (s.open) opened = true
      else if (opened && !appKit.getIsConnectedState()) done(() => reject(new Error('Conexión cancelada.')))
    })
    function done(fn: () => void) {
      unsubAcc()
      unsubState()
      fn()
    }
    if (appKit.getIsConnectedState()) done(resolve)
  })
}

function friendly(e: unknown): Error {
  const err = e as { code?: unknown; message?: string; shortMessage?: string; info?: { error?: { code?: number } } }
  const code = err?.code
  const msg = String(err?.shortMessage ?? err?.message ?? '')
  if (code === 'ACTION_REJECTED' || code === 4001 || err?.info?.error?.code === 4001 || /reject|denied|cancel/i.test(msg))
    return new Error('Rechazaste la operación en tu wallet.')
  if (code === 'INSUFFICIENT_FUNDS' || /insufficient funds/i.test(msg))
    return new Error('Fondos insuficientes en la red de prueba para este pago.')
  if (/chain|network|4902/i.test(msg)) return new Error('Red incorrecta: cambia tu wallet a la red de prueba indicada.')
  return new Error(err?.message?.startsWith('Conexión') ? err.message : 'No se pudo completar el pago con Tangem. Intenta de nuevo.')
}

export type TangemPayStage = 'connecting' | 'signing'

export async function payWithTangem(
  { to, amountMxn }: { to: string; amountMxn: number },
  onStage?: (s: TangemPayStage) => void,
): Promise<string> {
  if (!TANGEM_ENABLED) throw new Error('El pago con Tangem no está configurado (falta VITE_WALLETCONNECT_PROJECT_ID).')

  // Sandbox de demo: misma interfaz y mismo contrato tx_hash, sin mover fondos.
  // Solo se activa con VITE_TANGEM_DEMO=true y sin projectId real.
  if (TANGEM_DEMO && !TANGEM_LIVE) {
    onStage?.('connecting')
    await new Promise((resolve) => setTimeout(resolve, 650))
    onStage?.('signing')
    await new Promise((resolve) => setTimeout(resolve, 950))
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    return '0x' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }

  try {
    onStage?.('connecting')
    const { appKit, network } = await getAppKit()
    if (!appKit.getIsConnectedState()) {
      await appKit.open()
      await waitForConnection(appKit)
      await appKit.close()
    }
    if (Number(appKit.getChainId()) !== Number(network.id)) {
      try {
        await appKit.switchNetwork(network)
      } catch {
        throw new Error(`Red incorrecta: cambia tu wallet a ${network.name} (chain ${network.id}).`)
      }
    }
    const raw = appKit.getWalletProvider()
    if (!raw) throw new Error('No hay wallet conectada.')
    const { BrowserProvider } = await import('ethers')
    const provider = new BrowserProvider(raw as Eip1193Provider, Number(network.id))
    const current = (await provider.getNetwork()).chainId
    if (current !== BigInt(network.id)) {
      throw new Error(`Red incorrecta: cambia tu wallet a ${network.name} (chain ${network.id}).`)
    }
    const signer = await provider.getSigner()
    onStage?.('signing')
    const value = (BigInt(Math.round(amountMxn * 100)) * WEI_PER_MXN) / 100n
    const tx = await signer.sendTransaction({ to, value })
    return tx.hash
  } catch (e) {
    if (e instanceof Error && /^(Red incorrecta|No hay wallet|El pago)/.test(e.message)) throw e
    throw friendly(e)
  }
}
