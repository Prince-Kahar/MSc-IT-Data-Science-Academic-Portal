"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowRight, Layers, ClipboardCheck } from "lucide-react";
import { Input } from "@/components/ui/form-controls";
import { Card, CardContent } from "@/components/ui/card";

interface StudentOfferingCard {
  offeringId: string;
  subjectCode: string;
  subjectTitle: string;
  programName: string;
  semesterTitle: string;
  facultyNames: string[];
  completedUnits: number;
  totalUnits: number;
  publishedTasks: number;
}

export function SubjectsGrid({ items }: { items: StudentOfferingCard[] }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.subjectCode.toLowerCase().includes(q) ||
        i.subjectTitle.toLowerCase().includes(q) ||
        i.facultyNames.some((f) => f.toLowerCase().includes(q))
    );
  }, [items, search]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search subjects by code, title, or faculty..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <Card key={item.offeringId} className="hover:border-blue-300 transition-colors">
            <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {item.subjectCode}
                  </span>
                  <span className="text-xs text-slate-500">{item.semesterTitle}</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  {item.subjectTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  Faculty:{" "}
                  {item.facultyNames.length > 0
                    ? item.facultyNames.join(", ")
                    : "Assigned"}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    {item.completedUnits}/{item.totalUnits} units completed
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    {item.publishedTasks} practicals
                  </span>
                </div>
                <Link
                  href={`/student/subjects/${item.offeringId}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <span>Open Subject</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
