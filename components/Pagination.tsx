"use client";

import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useLocale } from "@/components/LocaleProvider";

interface PaginationProps {
  currentPage: number;
  lastPage: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  lastPage,
  total,
  onPageChange,
}: PaginationProps) {
  const { t } = useLocale();

  if (lastPage <= 1 && total <= 20) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t.pagination.pageOf} <span className="font-semibold text-slate-700 dark:text-slate-200">{currentPage}</span>{" "}
        {t.pagination.of} <span className="font-semibold text-slate-700 dark:text-slate-200">{lastPage}</span>{" "}
        ({total} {t.pagination.total})
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <FiChevronLeft className="w-3.5 h-3.5" />
          {t.pagination.previous}
        </button>
        <button
          type="button"
          disabled={currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          {t.pagination.next}
          <FiChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
