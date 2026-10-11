export default function StepWizard({ steps, currentStep, onStepClick }) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between relative">
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200" />
        <div
          className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-jutu-400 to-jutu-600 transition-all duration-500"
          style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
        />
        {steps.map((step, idx) => (
          <div
            key={idx}
            onClick={() => onStepClick && idx <= currentStep && onStepClick(idx)}
            className={`relative z-10 flex flex-col items-center ${onStepClick && idx <= currentStep ? 'cursor-pointer' : ''}`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 transition-all duration-300 ${
                idx < currentStep
                  ? 'bg-jutu-500 border-jutu-500 text-white'
                  : idx === currentStep
                  ? 'bg-white border-jutu-500 text-jutu-500 shadow-warm scale-110'
                  : 'bg-white border-gray-300 text-gray-400'
              }`}
            >
              {idx < currentStep ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                idx + 1
              )}
            </div>
            <span
              className={`mt-2 text-xs font-medium whitespace-nowrap ${
                idx <= currentStep ? 'text-jutu-600' : 'text-gray-400'
              }`}
            >
              {step}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
