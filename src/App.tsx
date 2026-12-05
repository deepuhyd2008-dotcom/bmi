import React, { useMemo, useRef, useState } from 'react';
import { BmiForm } from './components/BmiForm';
import { BmiResultPanel } from './components/BmiResultPanel';
import { CategoryTable } from './components/CategoryTable';
import { CloudRecordsSection } from './components/CloudRecordsSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ScreeningSection } from './components/ScreeningSection';
import { calculateBmi, validateMeasurements } from './utils/bmi';

const DEFAULT_HEIGHT_M = '1.75';
const DEFAULT_WEIGHT_KG = '68.0';

export default function App() {
  const [heightInput, setHeightInput] = useState<string>(DEFAULT_HEIGHT_M);
  const [weightInput, setWeightInput] = useState<string>(DEFAULT_WEIGHT_KG);
  const [showValidation, setShowValidation] = useState<boolean>(true);
  const personInputRef = useRef<HTMLInputElement | null>(null);

  const validation = useMemo(
    () => validateMeasurements(heightInput, weightInput),
    [heightInput, weightInput]
  );

  const calculationResult = useMemo(() => {
    if (!validation.isValid || validation.heightMeters === null || validation.weightKg === null) {
      return null;
    }
    return calculateBmi(validation.heightMeters, validation.weightKg);
  }, [validation]);

  const handleHeightChange = (value: string) => {
    setHeightInput(value);
    setShowValidation(true);
  };

  const handleWeightChange = (value: string) => {
    setWeightInput(value);
    setShowValidation(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowValidation(true);
  };

  const handleClear = () => {
    setHeightInput('');
    setWeightInput('');
    setShowValidation(true);
  };

  const handleReset = () => {
    setHeightInput(DEFAULT_HEIGHT_M);
    setWeightInput(DEFAULT_WEIGHT_KG);
    setShowValidation(true);
  };

  const handleApplySample = (height: string, weight: string) => {
    setHeightInput(height);
    setWeightInput(weight);
    setShowValidation(true);
  };

  const handleLoadMeasurement = (height: string, weight: string) => {
    setHeightInput(height);
    setWeightInput(weight);
    setShowValidation(true);
    document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToSave = () => {
    document.getElementById('records')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      personInputRef.current?.focus();
    }, 250);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header onReset={handleReset} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Page Heading */}
        <section className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>Metric Anthropometry</span>
            <span aria-hidden="true">·</span>
            <span>Adults 20+ Years</span>
            <span aria-hidden="true">·</span>
            <span>Screening Measure Only</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Body Mass Index Calculator
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Compute Body Mass Index from height in metres and weight in kilograms, save records for
            multiple people in cloud storage, and review standard adult screening thresholds.
          </p>
        </section>

        {/* Primary Split Workspace: Height/Weight Form + Result Panel */}
        <div
          id="calculator"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          <div className="lg:col-span-5">
            <BmiForm
              heightInput={heightInput}
              weightInput={weightInput}
              errors={validation.errors}
              showValidation={showValidation}
              onHeightChange={handleHeightChange}
              onWeightChange={handleWeightChange}
              onSubmit={handleSubmit}
              onClear={handleClear}
              onApplySample={handleApplySample}
            />
          </div>

          <div className="lg:col-span-7">
            <BmiResultPanel
              result={calculationResult}
              errors={validation.errors}
              onSaveToCloud={handleJumpToSave}
            />
          </div>
        </div>

        {/* Cloud Storage Records Directory */}
        <ErrorBoundary>
          <CloudRecordsSection
            currentResult={calculationResult}
            onLoadMeasurement={handleLoadMeasurement}
            personInputRef={personInputRef}
          />
        </ErrorBoundary>

        {/* Standard Adult Category Table */}
        <CategoryTable
          activeCategoryId={calculationResult?.category.id ?? null}
          computedBmi={calculationResult?.roundedBmi ?? null}
        />

        {/* Methodology & Screening Disclaimer */}
        <ScreeningSection />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            Metric BMI Reference · Calculated via{' '}
            <span className="font-mono text-slate-700">weight (kg) / height (m)²</span>
          </p>
          <p>Screening measure only — not a substitute for professional medical diagnosis.</p>
        </div>
      </footer>
    </div>
  );
}
