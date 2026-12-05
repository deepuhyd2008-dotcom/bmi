export type BmiCategoryId =
  | 'underweight'
  | 'healthy'
  | 'overweight'
  | 'obesity_1'
  | 'obesity_2'
  | 'obesity_3';

export interface BmiCategoryInfo {
  id: BmiCategoryId;
  label: string;
  rangeLabel: string;
  clinicalNote: string;
  glyph: string;
  textClass: string;
  badgeBgClass: string;
  barColorClass: string;
  minInclusive: number | null;
  maxExclusive: number | null;
}

export const ADULT_BMI_CATEGORIES: BmiCategoryInfo[] = [
  {
    id: 'underweight',
    label: 'Underweight',
    rangeLabel: '< 18.5',
    clinicalNote: 'Below standard adult reference weight range',
    glyph: '▼',
    textClass: 'text-sky-700',
    badgeBgClass: 'bg-sky-50',
    barColorClass: 'bg-sky-500',
    minInclusive: null,
    maxExclusive: 18.5,
  },
  {
    id: 'healthy',
    label: 'Healthy Weight',
    rangeLabel: '18.5 – 24.9',
    clinicalNote: 'Within standard adult reference weight range',
    glyph: '●',
    textClass: 'text-teal-700',
    badgeBgClass: 'bg-teal-50',
    barColorClass: 'bg-teal-600',
    minInclusive: 18.5,
    maxExclusive: 25.0,
  },
  {
    id: 'overweight',
    label: 'Overweight',
    rangeLabel: '25.0 – 29.9',
    clinicalNote: 'Above standard adult reference weight range',
    glyph: '▲',
    textClass: 'text-amber-700',
    badgeBgClass: 'bg-amber-50',
    barColorClass: 'bg-amber-500',
    minInclusive: 25.0,
    maxExclusive: 30.0,
  },
  {
    id: 'obesity_1',
    label: 'Obesity (Class I)',
    rangeLabel: '30.0 – 34.9',
    clinicalNote: 'Moderate elevated weight-to-height ratio',
    glyph: '■',
    textClass: 'text-orange-700',
    badgeBgClass: 'bg-orange-50',
    barColorClass: 'bg-orange-500',
    minInclusive: 30.0,
    maxExclusive: 35.0,
  },
  {
    id: 'obesity_2',
    label: 'Obesity (Class II)',
    rangeLabel: '35.0 – 39.9',
    clinicalNote: 'High elevated weight-to-height ratio',
    glyph: '■',
    textClass: 'text-rose-700',
    badgeBgClass: 'bg-rose-50',
    barColorClass: 'bg-rose-500',
    minInclusive: 35.0,
    maxExclusive: 40.0,
  },
  {
    id: 'obesity_3',
    label: 'Obesity (Class III)',
    rangeLabel: '≥ 40.0',
    clinicalNote: 'Severe elevated weight-to-height ratio',
    glyph: '◆',
    textClass: 'text-red-800',
    badgeBgClass: 'bg-red-50',
    barColorClass: 'bg-red-700',
    minInclusive: 40.0,
    maxExclusive: null,
  },
];

export interface ValidationErrors {
  height?: string;
  weight?: string;
}

export interface BmiCalculationResult {
  heightMeters: number;
  weightKg: number;
  heightSquared: number;
  rawBmi: number;
  roundedBmi: number;
  category: BmiCategoryInfo;
  healthyWeightMinKg: number;
  healthyWeightMaxKg: number;
}

export const HEIGHT_MIN_M = 0.5;
export const HEIGHT_MAX_M = 2.75;
export const WEIGHT_MIN_KG = 10;
export const WEIGHT_MAX_KG = 500;

const NUMERIC_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

export function validateMeasurements(
  heightInput: string,
  weightInput: string
): {
  isValid: boolean;
  errors: ValidationErrors;
  heightMeters: number | null;
  weightKg: number | null;
} {
  const errors: ValidationErrors = {};
  const trimmedHeight = heightInput.trim();
  const trimmedWeight = weightInput.trim();

  let parsedHeight: number | null = null;
  if (!trimmedHeight) {
    errors.height = 'Enter height in metres (e.g. 1.75).';
  } else if (!NUMERIC_PATTERN.test(trimmedHeight)) {
    errors.height = 'Height must be a valid number in metres.';
  } else {
    const num = Number(trimmedHeight);
    if (!Number.isFinite(num) || num <= 0) {
      errors.height = 'Height must be greater than 0 metres.';
    } else if (num >= 50 && num <= 275) {
      const suggestedMeters = (num / 100).toFixed(2);
      errors.height = `Enter height in metres, not centimetres (try ${suggestedMeters} m).`;
    } else if (num < HEIGHT_MIN_M || num > HEIGHT_MAX_M) {
      errors.height = `Height must be between ${HEIGHT_MIN_M.toFixed(2)} m and ${HEIGHT_MAX_M.toFixed(2)} m.`;
    } else {
      parsedHeight = num;
    }
  }

  let parsedWeight: number | null = null;
  if (!trimmedWeight) {
    errors.weight = 'Enter weight in kilograms (e.g. 68.0).';
  } else if (!NUMERIC_PATTERN.test(trimmedWeight)) {
    errors.weight = 'Weight must be a valid number in kilograms.';
  } else {
    const num = Number(trimmedWeight);
    if (!Number.isFinite(num) || num <= 0) {
      errors.weight = 'Weight must be greater than 0 kilograms.';
    } else if (num < WEIGHT_MIN_KG || num > WEIGHT_MAX_KG) {
      errors.weight = `Weight must be between ${WEIGHT_MIN_KG} kg and ${WEIGHT_MAX_KG} kg.`;
    } else {
      parsedWeight = num;
    }
  }

  return {
    isValid: !errors.height && !errors.weight && parsedHeight !== null && parsedWeight !== null,
    errors,
    heightMeters: parsedHeight,
    weightKg: parsedWeight,
  };
}

export function classifyAdultBmi(bmiRounded: number): BmiCategoryInfo {
  if (bmiRounded < 18.5) {
    return ADULT_BMI_CATEGORIES[0];
  }
  if (bmiRounded < 25.0) {
    return ADULT_BMI_CATEGORIES[1];
  }
  if (bmiRounded < 30.0) {
    return ADULT_BMI_CATEGORIES[2];
  }
  if (bmiRounded < 35.0) {
    return ADULT_BMI_CATEGORIES[3];
  }
  if (bmiRounded < 40.0) {
    return ADULT_BMI_CATEGORIES[4];
  }
  return ADULT_BMI_CATEGORIES[5];
}

export function calculateBmi(heightMeters: number, weightKg: number): BmiCalculationResult {
  const heightSquared = heightMeters * heightMeters;
  const rawBmi = weightKg / heightSquared;
  const roundedBmi = Math.round(rawBmi * 10) / 10;
  const category = classifyAdultBmi(roundedBmi);
  const healthyWeightMinKg = Math.round(18.5 * heightSquared * 10) / 10;
  const healthyWeightMaxKg = Math.round(24.9 * heightSquared * 10) / 10;

  return {
    heightMeters,
    weightKg,
    heightSquared,
    rawBmi,
    roundedBmi,
    category,
    healthyWeightMinKg,
    healthyWeightMaxKg,
  };
}
