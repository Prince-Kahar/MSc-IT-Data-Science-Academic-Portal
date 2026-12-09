import { GraduationCap, Loader2 } from "lucide-react";

export default function RootLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Loading MSc IT &amp; Data Science Academic Portal...</span>
        </div>
      </div>
    </div>
  );
}
