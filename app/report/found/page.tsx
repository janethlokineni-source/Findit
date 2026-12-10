import { ReportForm } from '@/components/ReportForm';

export default function ReportFoundPage() {
  return (
    <div className="space-y-6">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
          Found Item Report
        </span>
        <h1 className="text-3xl font-black mt-1">Report a Found Belonging</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Hide one distinguishing detail so only the true owner can verify and claim it.
        </p>
      </div>
      <ReportForm type="found" />
    </div>
  );
}
