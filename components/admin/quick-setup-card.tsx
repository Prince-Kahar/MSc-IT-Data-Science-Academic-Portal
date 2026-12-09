"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Loader2, Sparkles, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { quickSetupDepartmentAction } from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface QuickSetupCardProps {
  programsCount: number;
  academicYearsCount: number;
  activeCohorts: number;
  semestersCount: number;
  totalSubjects: number;
  offeringsCount: number;
  totalFaculty: number;
  facultyAssignmentsCount: number;
  totalStudents: number;
}

export function QuickSetupCard({
  programsCount,
  academicYearsCount,
  activeCohorts,
  semestersCount,
  totalSubjects,
  offeringsCount,
  totalFaculty,
  facultyAssignmentsCount,
  totalStudents,
}: QuickSetupCardProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const step1Done = programsCount >= 2 && semestersCount >= 2;
  const step2Done = academicYearsCount >= 1 && activeCohorts >= 1;
  const step3Done = totalSubjects >= 1 && offeringsCount >= 1;
  const step4Done = totalFaculty >= 1 && facultyAssignmentsCount >= 1;

  const structureReady = step1Done && step2Done;
  const coreReady = structureReady && step3Done;
  const allDone = coreReady && step4Done && totalStudents >= 1;

  if (allDone) {
    return null;
  }

  const steps = [
    {
      done: step1Done,
      title: "1. Programmes & Semesters",
      detail: `${programsCount} active programme(s), ${semestersCount} semester(s)`,
      href: "/admin/programmes",
      cta: "Manage",
    },
    {
      done: step2Done,
      title: "2. Academic Year & Batches",
      detail: `${academicYearsCount} academic year(s), ${activeCohorts} active batch(es)`,
      href: "/admin/cohorts",
      cta: "Configure",
    },
    {
      done: step3Done,
      title: "3. Subjects & Offerings",
      detail: `${totalSubjects} subject(s), ${offeringsCount} offering(s)`,
      href: "/admin/subject-offerings",
      cta: "Offerings",
    },
    {
      done: step4Done,
      title: "4. Faculty & Assignments",
      detail: `${totalFaculty} faculty, ${facultyAssignmentsCount} assignment(s)`,
      href: "/admin/faculty",
      cta: "Add Faculty",
    },
  ];

  async function handleQuickSetup() {
    setBusy(true);
    const res = await quickSetupDepartmentAction();
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Card className="border-blue-200 bg-gradient-to-br from-blue-50/70 to-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base text-slate-900">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span>
              {coreReady
                ? "Final Setup Steps"
                : "Easy Start: Department Setup Guide"}
            </span>
          </CardTitle>
          <p className="text-xs text-slate-600 mt-1">
            {coreReady
              ? "Your programmes, batches, and subjects are ready. Next, add faculty and approve students."
              : "Initialize MSc IT & MSc Data Science programmes, academic year, batches, and semesters with one click, then add your subjects."}
          </p>
        </div>

        {!structureReady && (
          <Button onClick={handleQuickSetup} disabled={busy} size="sm">
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>1-Click Structure Setup</span>
          </Button>
        )}
      </CardHeader>

      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <Link
              key={step.title}
              href={step.href}
              className={`group flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                step.done
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-slate-200 bg-white hover:border-blue-300"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    {step.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {step.detail}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-end text-[11px] font-medium text-blue-600 group-hover:text-blue-700">
                <span>{step.cta}</span>
                <ArrowRight className="ml-1 h-3 w-3" />
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
