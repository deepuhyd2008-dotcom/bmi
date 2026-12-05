import { ArrowDownRight, Info } from 'lucide-react';
import { BmiCalculationResult, ValidationErrors } from '../utils/bmi';

interface BmiResultPanelProps {
  result: BmiCalculationResult | null;
  errors: ValidationErrors;
  onSaveToCloud?: () => void;
}

const SCALE_MIN = 12;
const SCALE_MAX = 44;

function clampScalePercent(bmi: number): number {
  const clamped = Math.max(SCALE_MIN, Math.min(SCALE_MAX, bmi));
  return ((clamped - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
}

export function BmiResultPanel({ result, errors, onSaveToCloud }: BmiResultPanelProps) {
  const markerPercent = result ? clampScalePercent(result.roundedBmi) : 0;
  const markerX = (markerPercent / 100) * 600;

  const segUnderweight = ((18.5 - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 600;
  const segHealthy = ((25.0 - 18.5) / (SCALE_MAX - SCALE_MIN)) * 600;
  const segOverweight = ((30.0 - 25.0) / (SCALE_MAX - SCALE_MIN)) * 600;
  const segObesity1 = ((35.0 - 30.0) / (SCALE_MAX - SCALE_MIN)) * 600;
  const segObesity2 = ((40.0 - 35.0) / (SCALE_MAX - SCALE_MIN)) * 600;
  const segObesity3 = ((SCALE_MAX - 40.0) / (SCALE_MAX - SCALE_MIN)) * 600;

  const thresholds = [
    { value: '18.5', x: segUnderweight },
    { value: '25.0', x: segUnderweight + segHealthy },
    { value: '30.0', x: segUnderweight + segHealthy + segOverweight },
    { value: '35.0', x: segUnderweight + segHealthy + segOverweight + segObesity1 },
    { value: '40.0', x: segUnderweight + segHealthy + segOverweight + segObesity1 + segObesity2 },
  ];

  const errorList = [errors.height, errors.weight].filter(Boolean) as string[];

  return (
    <section
      aria-labelledby="result-panel-heading"
      aria-live="polite"
      className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between h-full"
    >
      <div className="space-y-6">
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
          <h2 id="result-panel-heading" className="text-lg font-semibold text-slate-900">
            Computed Result
          </h2>
          <span className="text-xs font-mono text-slate-500">
            Formula: weight / height²
          </span>
        </div>

        {result ? (
          <>
            {/* Primary BMI Value & Category Readout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <p className="text-xs font-medium text-slate-500">Body Mass Index</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-5xl font-mono font-semibold tracking-tight text-slate-900 tabular-nums">
                    {result.roundedBmi.toFixed(1)}
                  </span>
                  <span className="text-sm font-mono text-slate-500">kg/m²</span>
                </div>
              </div>

              <div className={`p-4 rounded-md border border-slate-200 ${result.category.badgeBgClass}`}>
                <p className="text-xs font-medium text-slate-600">Adult Category</p>
                <p className={`mt-1 text-lg font-semibold ${result.category.textClass}`}>
                  <span aria-hidden="true" className="mr-1.5">
                    {result.category.glyph}
                  </span>
                  {result.category.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Reference range: <span className="font-mono tabular-nums">{result.category.rangeLabel}</span> kg/m²
                </p>
              </div>
            </div>

            {/* Calibrated Linear Spectrum Scale */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Position on Adult BMI Continuum</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {result.roundedBmi.toFixed(1)} kg/m²
                </span>
              </div>

              <svg
                viewBox="-8 0 616 66"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label={`BMI scale showing ${result.roundedBmi.toFixed(1)} kg/m² in the ${result.category.label} range`}
              >
                {/* Segmented Bar Track */}
                <g transform="translate(0, 22)">
                  <rect x={0} y={0} width={segUnderweight} height={12} rx={2} fill="#0ea5e9" />
                  <rect x={segUnderweight + 1} y={0} width={segHealthy - 1} height={12} fill="#0f766e" />
                  <rect
                    x={segUnderweight + segHealthy + 1}
                    y={0}
                    width={segOverweight - 1}
                    height={12}
                    fill="#f59e0b"
                  />
                  <rect
                    x={segUnderweight + segHealthy + segOverweight + 1}
                    y={0}
                    width={segObesity1 - 1}
                    height={12}
                    fill="#f97316"
                  />
                  <rect
                    x={segUnderweight + segHealthy + segOverweight + segObesity1 + 1}
                    y={0}
                    width={segObesity2 - 1}
                    height={12}
                    fill="#f43f5e"
                  />
                  <rect
                    x={segUnderweight + segHealthy + segOverweight + segObesity1 + segObesity2 + 1}
                    y={0}
                    width={segObesity3 - 1}
                    height={12}
                    rx={2}
                    fill="#b91c1c"
                  />
                </g>

                {/* Threshold Ticks & Numeric Labels */}
                {thresholds.map((t) => (
                  <g key={t.value} transform={`translate(${t.x}, 36)`}>
                    <line x1={0} y1={0} x2={0} y2={6} stroke="#94a3b8" strokeWidth={1} />
                    <text
                      x={0}
                      y={19}
                      textAnchor="middle"
                      fill="#64748b"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {t.value}
                    </text>
                  </g>
                ))}

                {/* Active Position Marker (Compositor Transform Only) */}
                <g
                  style={{
                    transform: `translateX(${markerX}px)`,
                    transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <polygon points="-6,10 6,10 0,19" fill="#0f172a" />
                  <rect x={-1.5} y={19} width={3} height={18} fill="#0f172a" rx={1} />
                </g>
              </svg>
            </div>

            {/* Live Mathematical Breakdown & Height Reference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <p className="text-xs font-medium text-slate-500">Calculation Breakdown</p>
                <p className="mt-1.5 text-sm font-mono tabular-nums text-slate-800">
                  {result.weightKg.toFixed(1)} ÷ ({result.heightMeters.toFixed(2)})²
                </p>
                <p className="mt-0.5 text-xs font-mono tabular-nums text-slate-600">
                  = {result.weightKg.toFixed(1)} ÷ {result.heightSquared.toFixed(4)} ={' '}
                  <span className="font-semibold text-slate-900">{result.rawBmi.toFixed(2)}</span>
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Reference Weight for {result.heightMeters.toFixed(2)} m
                </p>
                <p className="mt-1.5 text-sm font-mono tabular-nums font-semibold text-slate-900">
                  {result.healthyWeightMinKg.toFixed(1)} – {result.healthyWeightMaxKg.toFixed(1)} kg
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Corresponds to 18.5 – 24.9 kg/m²
                </p>
              </div>
            </div>

            {onSaveToCloud && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onSaveToCloud}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-950 hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  <span>Record this measurement for a person in Cloud Storage</span>
                  <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="py-8 px-5 bg-slate-50 border border-slate-200 rounded-md space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-mono font-semibold text-slate-400 tabular-nums">
                --.-
              </span>
              <span className="text-sm font-mono text-slate-400">kg/m²</span>
            </div>
            <p className="text-sm font-medium text-slate-800">
              Valid measurements required to calculate Body Mass Index.
            </p>
            {errorList.length > 0 && (
              <ul className="space-y-1 text-xs text-rose-700 list-disc pl-4">
                {errorList.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Prominent Screening Disclaimer Inside Result Panel */}
      <div className="mt-6 pt-5 border-t border-slate-200">
        <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-md p-4">
          <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">
              Screening Measure, Not a Diagnosis:
            </span>{' '}
            BMI is a population-level screening estimate based strictly on height and weight. It
            does not directly measure body fat, muscle mass, or individual health risk. Consult a
            qualified healthcare professional for clinical evaluation.
          </div>
        </div>
      </div>
    </section>
  );
}
