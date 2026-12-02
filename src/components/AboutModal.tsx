import React from 'react';
import { X, ShieldCheck, Cpu, Terminal, Compass } from 'lucide-react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              About TestBench &amp; Engineering Philosophy
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-sm text-slate-600 dark:text-slate-300">
          <blockquote className="p-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-500/5 text-slate-800 dark:text-slate-100 font-medium italic">
            “Don&apos;t just test whether the software works. Challenge how it can fail.”
          </blockquote>

          <p>
            <strong>TestBench</strong> is an open-source, interactive QA engineering workbench built for
            Functional QA Engineers, SDETs, API Testers, and Developers. It turns testing practices
            from enterprise e-commerce, product catalog systems, vendor portals, and API integrations into
            structured, repeatable engineering workflows.
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                <Compass className="w-4 h-4 text-emerald-500" />
                Core Testing Expertise
              </div>
              <ul className="space-y-1 text-xs">
                <li>• Functional, SIT, UAT, Regression, Smoke &amp; Sanity</li>
                <li>• Exploratory, Negative, BVA &amp; Edge Case Design</li>
                <li>• Test Planning, RTM &amp; Release Quality Sign-offs</li>
              </ul>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                <Terminal className="w-4 h-4 text-sky-500" />
                Automation &amp; Tooling Stack
              </div>
              <ul className="space-y-1 text-xs">
                <li>• Selenium WebDriver, Java, Maven, TestNG &amp; POM</li>
                <li>• API Testing &amp; Automation (Postman, JavaScript)</li>
                <li>• Playwright, MCP &amp; AI-assisted QA Engineering</li>
              </ul>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 mb-1">
              <Cpu className="w-4 h-4 text-emerald-500" />
              How It Works (Local Rule-Based Engines)
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              All test case generation, edge-case checklists, API negative matrices, and risk scores
              run locally in pure TypeScript with zero external API dependencies. Core engines are
              unit-tested with Vitest so outputs remain predictable and repeatable across runs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
