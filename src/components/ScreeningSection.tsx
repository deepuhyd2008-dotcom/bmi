import { ShieldAlert } from 'lucide-react';

export function ScreeningSection() {
  return (
    <div className="space-y-8">
      {/* Methodology Summary */}
      <section
        id="methodology"
        aria-labelledby="methodology-heading"
        className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8"
      >
        <div className="border-b border-slate-200 pb-4 mb-6">
          <h2 id="methodology-heading" className="text-lg font-semibold text-slate-900">
            Calculation Methodology
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Standard metric formula and scope for adult Body Mass Index screening.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">01. Metric Formula</h3>
            <p className="text-sm leading-relaxed text-slate-600">
              BMI is computed by dividing body mass in kilograms by the square of height in metres:{' '}
              <span className="font-mono text-slate-800 whitespace-nowrap">BMI = kg / m²</span>.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">02. Adult Reference Scope</h3>
            <p className="text-sm leading-relaxed text-slate-600">
              The fixed category thresholds above apply to adults aged 20 years and older, regardless
              of sex. Children and adolescents require age- and sex-specific growth percentiles.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">03. Composition Context</h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Because BMI uses total body mass, muscular individuals may register higher values
              without excess adiposity, while older adults with reduced muscle mass may register lower.
            </p>
          </div>
        </div>
      </section>

      {/* Screening Disclaimer */}
      <section
        id="disclaimer"
        aria-labelledby="disclaimer-heading"
        className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8"
      >
        <div className="flex items-start gap-4">
          <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-md shrink-0">
            <ShieldAlert className="w-5 h-5 text-slate-700" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 id="disclaimer-heading" className="text-base font-semibold text-slate-900">
              Clinical Screening Disclaimer: BMI Is Not a Diagnosis
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 max-w-4xl">
              Body Mass Index is a simple arithmetic screening measure intended to identify broad
              weight categories across populations. It is <strong className="font-semibold text-slate-900">not a medical diagnosis</strong> and does not
              directly measure body fat percentage, visceral adiposity, metabolic health, or disease
              risk. A qualified healthcare professional should evaluate BMI alongside clinical history,
              waist circumference, blood pressure, and laboratory markers before making medical
              recommendations.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
