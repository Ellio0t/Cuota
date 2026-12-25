import { ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { LegalTab } from '../types';

interface LegalDisclosureModalProps {
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalDisclosureModal({
  activeTab,
  onChangeTab,
  onClose,
}: LegalDisclosureModalProps) {
  const { t } = useI18n();
  if (!activeTab) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-[#13161E] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2
              id="legal-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              {t.legalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 pb-2">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
            role="tablist"
            aria-label={t.legalTitle}
          >
            {(
              [
                { id: 'disclosure', label: t.affiliatesShort },
                { id: 'privacy', label: t.privacy },
                { id: 'terms', label: t.terms },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 pt-3 overflow-y-auto space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {activeTab === 'disclosure' && (
            <>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.disclosureTitle}
              </h3>
              <p>
                <strong>Cuota es 100% gratuita para ti y no muestra anuncios invasivos.</strong> Para
                sostener el desarrollo y alojamiento de la plataforma, utilizamos dos vías
                transparentes:
              </p>
              <p>
                <strong>1. Ecosistema propio:</strong> Dentro de la sección de beneficios y el
                catálogo presentamos nuestras propias aplicaciones (como NodyFlow y Winit)
                con descuentos o meses gratuitos exclusivos para usuarios de Cuota.
              </p>
              <p>
                <strong>2. Enlaces de afiliado útiles:</strong> Algunos enlaces hacia servicios
                externos de software o tarjetas virtuales marcados como enlaces de afiliado pueden
                generarnos una comisión si decides registrarte o contratar un plan a través de ellos,
                siempre <strong>sin ningún costo adicional para ti</strong>.
              </p>
              <p>
                Solo recomendamos herramientas que ayudan directamente a organizar, automatizar o
                reducir el costo de tus suscripciones. Nunca vendemos ni compartimos tus datos
                personales o financieros con terceros.
              </p>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.privacyTitle}
              </h3>
              <p>
                <strong>Datos que guardamos:</strong> Cuando inicias sesión con Google, sincronizamos
                únicamente las suscripciones, calendarios compartidos, preferencias y alias de
                métodos de pago que tú registras voluntariamente en Firestore bajo tu cuenta.
              </p>
              <p>
                <strong>Seguridad financiera:</strong> Cuota nunca solicita ni almacena números
                completos de tarjeta, códigos CVV, fechas de vencimiento ni credenciales bancarias.
                Los alias de tu billetera son estrictamente privados y jamás se comparten con
                colaboradores de suscripciones compartidas.
              </p>
              <p>
                <strong>Permiso opcional de Gmail:</strong> Si autorizas el envío de recordatorios
                por correo, el token se usa exclusivamente para redactar y enviar el mensaje que tú
                confirmas en pantalla; no leemos tu bandeja de entrada ni guardamos tu token en
                servidores.
              </p>
              <p>
                <strong>Métricas de enlaces:</strong> Los clics en beneficios registran únicamente el
                identificador de la oferta y la sección de origen de forma agregada, sin correo ni
                datos personales.
              </p>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.termsTitle}
              </h3>
              <p>
                Cuota es una herramienta informativa de organización personal y grupal para llevar el
                control de fechas y montos de tus suscripciones recurrentes.
              </p>
              <p>
                Cuota no procesa pagos bancarios ni cancela suscripciones en tu nombre. Cada usuario
                es responsable de verificar los cobros reales directamente con sus proveedores y
                entidades financieras.
              </p>
              <p>
                Las promociones, descuentos y condiciones de herramientas de terceros están sujetas a
                las políticas vigentes de cada proveedor al momento de la contratación.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
