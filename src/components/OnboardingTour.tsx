'use client';

import { useState, useEffect } from 'react';

interface TourStep {
  target: string;
  title: string;
  content: string;
  position: 'top' | 'bottom' | 'left' | 'right';
}

const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="search"]',
    title: 'Search for Players',
    content: 'Enter a Riot ID (GameName#TAG) to start scouting. We\'ll automatically detect when you\'re in a game.',
    position: 'bottom',
  },
  {
    target: '[data-tour="game-status"]',
    title: 'Game Detection',
    content: 'When you\'re in a game, we\'ll show the game status here and start loading opponent reports.',
    position: 'bottom',
  },
  {
    target: '[data-tour="opponents"]',
    title: 'Enemy Team',
    content: 'Click on any opponent to see their detailed scouting report with stats, champion pool, and weaknesses.',
    position: 'top',
  },
  {
    target: '[data-tour="favorites"]',
    title: 'Save Favorites',
    content: 'Star players you want to track regularly. Access them quickly from the favorites panel.',
    position: 'left',
  },
  {
    target: '[data-tour="shortcuts"]',
    title: 'Keyboard Shortcuts',
    content: 'Press Shift+? anytime to see available keyboard shortcuts for faster navigation.',
    position: 'left',
  },
];

const TOUR_STORAGE_KEY = 'rift-scout-tour-completed';

interface OnboardingTourProps {
  onComplete?: () => void;
}

export default function OnboardingTour({ onComplete }: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    // Check if tour was already completed
    const completed = localStorage.getItem(TOUR_STORAGE_KEY);
    if (!completed) {
      // Delay tour start to let page render
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const step = TOUR_STEPS[currentStep];
    const targetElement = document.querySelector(step.target);

    if (targetElement) {
      const rect = targetElement.getBoundingClientRect();
      const tooltipWidth = 300;
      const tooltipHeight = 150;
      const padding = 12;

      let top = 0;
      let left = 0;

      switch (step.position) {
        case 'bottom':
          top = rect.bottom + padding;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          break;
        case 'top':
          top = rect.top - tooltipHeight - padding;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          break;
        case 'left':
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.left - tooltipWidth - padding;
          break;
        case 'right':
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.right + padding;
          break;
      }

      // Keep tooltip in viewport
      left = Math.max(padding, Math.min(left, window.innerWidth - tooltipWidth - padding));
      top = Math.max(padding, Math.min(top, window.innerHeight - tooltipHeight - padding));

      setPosition({ top, left });

      // Highlight target
      targetElement.classList.add('tour-highlight');
      return () => targetElement.classList.remove('tour-highlight');
    }
  }, [currentStep, isVisible]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTour();
    }
  };

  const handleSkip = () => {
    completeTour();
  };

  const completeTour = () => {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    setIsVisible(false);
    onComplete?.();
  };

  if (!isVisible) return null;

  const step = TOUR_STEPS[currentStep];

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-[60] bg-black/60 pointer-events-none" />

      {/* Tooltip */}
      <div
        className="fixed z-[70] w-[300px] bg-rift-card border border-rift-accent rounded-xl shadow-2xl animate-scale-in"
        style={{ top: position.top, left: position.left }}
      >
        {/* Arrow */}
        <div
          className={`absolute w-3 h-3 bg-rift-card border-rift-accent rotate-45 ${
            step.position === 'bottom' ? '-top-1.5 left-1/2 -translate-x-1/2 border-l border-t' :
            step.position === 'top' ? '-bottom-1.5 left-1/2 -translate-x-1/2 border-r border-b' :
            step.position === 'left' ? '-right-1.5 top-1/2 -translate-y-1/2 border-t border-r' :
            '-left-1.5 top-1/2 -translate-y-1/2 border-b border-l'
          }`}
        />

        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-white">{step.title}</h3>
            <span className="text-xs text-gray-400">
              {currentStep + 1} / {TOUR_STEPS.length}
            </span>
          </div>

          {/* Content */}
          <p className="text-sm text-gray-300 mb-4">{step.content}</p>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleSkip}
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Skip tour
            </button>
            <button
              onClick={handleNext}
              className="px-4 py-2 bg-rift-accent text-rift-dark text-sm font-medium rounded-lg hover:bg-rift-accent/90 transition-colors"
            >
              {currentStep === TOUR_STEPS.length - 1 ? 'Got it!' : 'Next'}
            </button>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-1 pb-3">
          {TOUR_STEPS.map((_, idx) => (
            <div
              key={idx}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                idx === currentStep ? 'bg-rift-accent' : 'bg-gray-600'
              }`}
            />
          ))}
        </div>
      </div>

      {/* CSS for highlight */}
      <style jsx global>{`
        .tour-highlight {
          position: relative;
          z-index: 65;
          box-shadow: 0 0 0 4px rgba(0, 217, 255, 0.5), 0 0 20px rgba(0, 217, 255, 0.3);
          border-radius: 8px;
        }
      `}</style>
    </>
  );
}

export function resetTour() {
  localStorage.removeItem(TOUR_STORAGE_KEY);
}
