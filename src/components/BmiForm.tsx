import React from 'react';
import { AlertCircle, Calculator, RotateCcw } from 'lucide-react';
import {
  HEIGHT_MAX_M,
  HEIGHT_MIN_M,
  ValidationErrors,
  WEIGHT_MAX_KG,
  WEIGHT_MIN_KG,
} from '../utils/bmi';

interface BmiFormProps {
  heightInput: string;
  weightInput: string;
  errors: ValidationErrors;
  showValidation: boolean;
  onHeightChange: (value: string) => void;
  onWeightChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClear: () => void;
  onApplySample: (height: string, weight: string) => void;
}

const SAMPLE_PROFILES = [
  { label: '1.65 m · 48 kg', height: '1.65', weight: '48.0' },
  { label: '1.75 m · 68 kg', height: '1.75', weight: '68.0' },
  { label: '1.80 m · 88 kg', height: '1.80', weight: '88.0' },
  { label: '1.70 m · 96 kg', height: '1.70', weight: '96.0' },
];

export function BmiForm({
  heightInput,
  weightInput,
  errors,
  showValidation,
  onHeightChange,
  onWeightChange,
  onSubmit,
  onClear,
  onApplySample,
}: BmiFormProps) {
  const hasNumericHeight = heightInput.trim() !== '' && Number.isFinite(Number(heightInput));
  const numericHeight = Number(heightInput);
  const sliderHeight = hasNumericHeight
    ? Math.max(HEIGHT_MIN_M, Math.min(2.4, numericHeight))
    : 1.75;

  const hasNumericWeight = weightInput.trim() !== '' && Number.isFinite(Number(weightInput));
  const numericWeight = Number(weightInput);
  const sliderWeight = hasNumericWeight
    ? Math.max(WEIGHT_MIN_KG, Math.min(220, numericWeight))
    : 68;

  const heightError = showValidation ? errors.height : undefined;
  const weightError = showValidation ? errors.weight : undefined;

  return (
    <section
      aria-labelledby="input-form-heading"
      className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between h-full"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 id="input-form-heading" className="text-lg font-semibold text-slate-900">
            Anthropometric Inputs
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter adult height in metres and body weight in kilograms.
          </p>
        </div>

        {/* Height Input Group */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="height-input" className="text-sm font-semibold text-slate-800">
              Height
            </label>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Range: {HEIGHT_MIN_M.toFixed(2)} – {HEIGHT_MAX_M.toFixed(2)} m
            </span>
          </div>

          <div className="relative">
            <input
              id="height-input"
              name="height"
              type="text"
              inputMode="decimal"
              value={heightInput}
              onChange={(e) => onHeightChange(e.target.value)}
              placeholder="1.75"
              aria-invalid={Boolean(heightError)}
              aria-describedby={heightError ? 'height-error' : 'height-hint'}
              className={`w-full pr-14 pl-3.5 py-2.5 text-base font-mono tabular-nums bg-slate-50 border rounded-md transition-colors focus:outline-none focus:bg-white ${
                heightError
                  ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-300 text-slate-900 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15'
              }`}
            />
            <span
              aria-hidden="true"
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-xs font-mono font-medium text-slate-500 border-l border-slate-200 bg-slate-100/70 rounded-r-md select-none"
            >
              m
            </span>
          </div>

          <div>
            <input
              type="range"
              aria-label="Adjust height in metres"
              min={0.5}
              max={2.4}
              step={0.01}
              value={sliderHeight}
              onChange={(e) => onHeightChange(Number(e.target.value).toFixed(2))}
              className="w-full h-1.5 bg-slate-200 rounded-sm appearance-none cursor-pointer accent-teal-700"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums mt-1">
              <span>0.50 m</span>
              <span>1.45 m</span>
              <span>2.40 m</span>
            </div>
          </div>

          {heightError ? (
            <p
              id="height-error"
              role="alert"
              className="flex items-start gap-1.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{heightError}</span>
            </p>
          ) : (
            <p id="height-hint" className="text-xs text-slate-500">
              Example: 175 cm equals <span className="font-mono tabular-nums">1.75</span> m.
            </p>
          )}
        </div>

        {/* Weight Input Group */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="weight-input" className="text-sm font-semibold text-slate-800">
              Weight
            </label>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Range: {WEIGHT_MIN_KG} – {WEIGHT_MAX_KG} kg
            </span>
          </div>

          <div className="relative">
            <input
              id="weight-input"
              name="weight"
              type="text"
              inputMode="decimal"
              value={weightInput}
              onChange={(e) => onWeightChange(e.target.value)}
              placeholder="68.0"
              aria-invalid={Boolean(weightError)}
              aria-describedby={weightError ? 'weight-error' : 'weight-hint'}
              className={`w-full pr-14 pl-3.5 py-2.5 text-base font-mono tabular-nums bg-slate-50 border rounded-md transition-colors focus:outline-none focus:bg-white ${
                weightError
                  ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-300 text-slate-900 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15'
              }`}
            />
            <span
              aria-hidden="true"
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-xs font-mono font-medium text-slate-500 border-l border-slate-200 bg-slate-100/70 rounded-r-md select-none"
            >
              kg
            </span>
          </div>

          <div>
            <input
              type="range"
              aria-label="Adjust weight in kilograms"
              min={10}
              max={220}
              step={0.5}
              value={sliderWeight}
              onChange={(e) => onWeightChange(Number(e.target.value).toFixed(1))}
              className="w-full h-1.5 bg-slate-200 rounded-sm appearance-none cursor-pointer accent-teal-700"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums mt-1">
              <span>10 kg</span>
              <span>115 kg</span>
              <span>220 kg</span>
            </div>
          </div>

          {weightError ? (
            <p
              id="weight-error"
              role="alert"
              className="flex items-start gap-1.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{weightError}</span>
            </p>
          ) : (
            <p id="weight-hint" className="text-xs text-slate-500">
              Measured without heavy outerwear or footwear.
            </p>
          )}
        </div>

        {/* Form Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 active:translate-y-px transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
            <span>Calculate BMI</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </form>

      {/* Quick Reference Samples */}
      <div className="mt-6 pt-5 border-t border-slate-200">
        <p className="text-xs font-medium text-slate-500 mb-2.5">
          Sample test measurements
        </p>
        <div className="grid grid-cols-2 gap-2">
          {SAMPLE_PROFILES.map((sample) => {
            const isActive = heightInput === sample.height && weightInput === sample.weight;
            return (
              <button
                key={sample.label}
                type="button"
                onClick={() => onApplySample(sample.height, sample.weight)}
                className={`px-3 py-2 text-xs font-mono tabular-nums text-left border rounded-md transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  isActive
                    ? 'bg-teal-50 border-teal-700 text-teal-900 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
