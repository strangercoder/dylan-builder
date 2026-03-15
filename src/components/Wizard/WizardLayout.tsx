import { useProjectStore } from '../../hooks/useProjectStore';
import BasicsStep from './BasicsStep';
import ItemsStep from './ItemsStep';
import FiltersStep from './FiltersStep';
import ThemeStep from './ThemeStep';
import ExportStep from './ExportStep';

const STEPS = [
  { label: 'Basics', icon: '1' },
  { label: 'Items', icon: '2' },
  { label: 'Filters', icon: '3' },
  { label: 'Theme', icon: '4' },
  { label: 'Export', icon: '5' },
] as const;

function StepContent({ step }: { step: number }) {
  switch (step) {
    case 0:
      return <BasicsStep />;
    case 1:
      return <ItemsStep />;
    case 2:
      return <FiltersStep />;
    case 3:
      return <ThemeStep />;
    case 4:
      return <ExportStep />;
    default:
      return null;
  }
}

export default function WizardLayout() {
  const { step, title, items, setStep, resetProject } = useProjectStore();

  const handleReset = () => {
    if (window.confirm('Start over? This will erase all your progress.')) {
      resetProject();
    }
  };

  const canAdvance = (currentStep: number): boolean => {
    switch (currentStep) {
      case 0:
        return title.trim().length > 0;
      case 1:
        return items.length >= 2;
      default:
        return true;
    }
  };

  const goTo = (target: number) => {
    if (target >= 0 && target < STEPS.length) {
      setStep(target);
    }
  };

  const goPrev = () => goTo(step - 1);
  const goNext = () => {
    if (canAdvance(step)) goTo(step + 1);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">Sorter Builder</h1>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            Start Over
          </button>
        </div>
      </header>

      {/* Step indicator */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center">
            {STEPS.map((s, i) => {
              const isActive = step === i;
              const isCompleted = step > i;
              const isClickable = i <= step || canAdvance(i - 1);

              return (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    if (isClickable) goTo(i);
                  }}
                  disabled={!isClickable}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    isActive
                      ? 'border-blue-600 text-blue-600'
                      : isCompleted
                        ? 'border-transparent text-green-600 hover:text-green-700'
                        : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isCompleted
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {isCompleted ? (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      s.icon
                    )}
                  </span>
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <StepContent step={step} />
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-between mt-6">
          <button
            type="button"
            onClick={goPrev}
            disabled={step === 0}
            className="px-5 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Previous
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={!canAdvance(step)}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Next
            </button>
          ) : (
            <div />
          )}
        </div>
      </main>
    </div>
  );
}
