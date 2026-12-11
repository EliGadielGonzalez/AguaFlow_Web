import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado en la interfaz.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AguaFlow UI Error]', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
            <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
            <h1 className="mt-3 text-lg font-extrabold text-slate-900">
              Algo salió mal en esta pantalla
            </h1>
            <p className="mt-1 text-xs text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
            >
              <RotateCcw className="h-4 w-4" />
              Recargar AguaFlow
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
