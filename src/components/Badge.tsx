import React from 'react';
import { Priority, ExecutionStatus } from '../types/qa';

const PRIORITY_STYLES: Record<Priority, string> = {
  Critical:
    'bg-rose-500/15 text-rose-400 border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
  High: 'bg-amber-500/15 text-amber-600 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  Medium:
    'bg-sky-500/15 text-sky-600 border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
  Low: 'bg-slate-500/15 text-slate-600 border-slate-500/30 dark:bg-slate-500/15 dark:text-slate-300',
};

const STATUS_STYLES: Record<ExecutionStatus, string> = {
  Pass: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30 dark:text-emerald-300',
  Fail: 'bg-rose-500/15 text-rose-600 border-rose-500/30 dark:text-rose-300',
  Blocked: 'bg-amber-500/15 text-amber-600 border-amber-500/30 dark:text-amber-300',
  'Not Run': 'bg-slate-500/15 text-slate-500 border-slate-500/30 dark:text-slate-400',
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${PRIORITY_STYLES[priority]}`}
  >
    {priority}
  </span>
);

export const StatusBadge: React.FC<{ status: ExecutionStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATUS_STYLES[status]}`}
  >
    {status}
  </span>
);
