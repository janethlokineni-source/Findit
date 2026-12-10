import { ReportForm } from '@/components/ReportForm';

export default function ReportLostPage() {
  return (
    <div className="space-y-6">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-[#E5093D]">
          Lost Item Report
        </span>
        <h1 className="text-3xl font-black mt-1">Report a Lost Belonging</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          We&apos;ll immediately scan all found items and alert you on high-confidence matches.
        </p>
      </div>
      <ReportForm type="lost" />
    </div>
  );
}
