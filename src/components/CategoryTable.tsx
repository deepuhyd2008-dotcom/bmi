import { Check } from 'lucide-react';
import { ADULT_BMI_CATEGORIES, BmiCategoryId } from '../utils/bmi';

interface CategoryTableProps {
  activeCategoryId: BmiCategoryId | null;
  computedBmi: number | null;
}

export function CategoryTable({ activeCategoryId, computedBmi }: CategoryTableProps) {
  return (
    <section
      id="categories"
      aria-labelledby="category-table-heading"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-6 py-5 sm:px-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div>
          <h2 id="category-table-heading" className="text-lg font-semibold text-slate-900">
            Standard Adult BMI Category Table
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            World Health Organization (WHO) classification thresholds for adults aged 20 years and older.
          </p>
        </div>
        {computedBmi !== null && (
          <p className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
            Current BMI: <span className="font-semibold text-slate-900">{computedBmi.toFixed(1)} kg/m²</span>
          </p>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th scope="col" className="py-3.5 px-6 sm:px-8">
                Category
              </th>
              <th scope="col" className="py-3.5 px-4">
                BMI Range (kg/m²)
              </th>
              <th scope="col" className="py-3.5 px-4 hidden md:table-cell">
                Classification Note
              </th>
              <th scope="col" className="py-3.5 px-6 sm:px-8 text-right">
                Match
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {ADULT_BMI_CATEGORIES.map((category) => {
              const isActive = category.id === activeCategoryId;
              return (
                <tr
                  key={category.id}
                  aria-current={isActive ? 'true' : undefined}
                  className={
                    isActive
                      ? `${category.badgeBgClass} transition-colors`
                      : 'hover:bg-slate-50/70 transition-colors'
                  }
                >
                  <td
                    className={`py-4 px-6 sm:px-8 font-medium whitespace-nowrap ${
                      isActive ? `${category.textClass} font-semibold` : 'text-slate-900'
                    }`}
                  >
                    {category.label}
                  </td>
                  <td
                    className={`py-4 px-4 font-mono tabular-nums whitespace-nowrap ${
                      isActive ? 'text-slate-900 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    {category.rangeLabel}
                  </td>
                  <td className="py-4 px-4 text-slate-600 hidden md:table-cell">
                    {category.clinicalNote}
                  </td>
                  <td className="py-4 px-6 sm:px-8 text-right whitespace-nowrap">
                    {isActive ? (
                      <span
                        className={`inline-flex items-center justify-end gap-1.5 text-xs font-semibold ${category.textClass}`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-slate-400" aria-label="Not active">
                        —
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
