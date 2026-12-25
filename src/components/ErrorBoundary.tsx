import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'Ocurrió un error inesperado al cargar la aplicación.';
    if (error.message.includes('Missing or insufficient permissions')) {
      readable = 'No tienes permisos suficientes para realizar esta operación en la base de datos.';
    } else if (error.message.includes('Quota exceeded')) {
      readable = 'Se alcanzó el límite diario gratuito de la base de datos. Intenta nuevamente mañana.';
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F6F8] dark:bg-[#0A0C10]">
          <div className="max-w-md w-full p-8 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 text-center">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              Algo salió mal
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
