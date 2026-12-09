"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/form-controls";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { formatFileSize, formatIST } from "@/lib/utils";

interface MaterialItem {
  id: string;
  title: string;
  material_type: string;
  file_name: string;
  file_size_bytes: number;
  created_at: string;
  offering_id: string;
  subjectCode: string;
  subjectTitle: string;
  unitNumber: number;
  unitTitle: string;
}

export function MaterialsBrowser({ items }: { items: MaterialItem[] }) {
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const subjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of items) {
      map.set(m.offering_id, `${m.subjectCode} — ${m.subjectTitle}`);
    }
    return Array.from(map.entries());
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (subjectFilter !== "all" && m.offering_id !== subjectFilter) return false;
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.unitTitle.toLowerCase().includes(q) &&
        !m.file_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, subjectFilter]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 max-w-2xl">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by material or unit title..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
        >
          <option value="all">All Subjects</option>
          {subjects.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Subject &amp; Unit</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Uploaded</th>
              <th className="px-4 py-3 text-right">Download</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No matching study materials found.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{m.title}</p>
                    <p className="text-xs text-slate-500">
                      {m.file_name} ({formatFileSize(m.file_size_bytes)})
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    <p className="font-medium">
                      {m.subjectCode} — {m.subjectTitle}
                    </p>
                    <p className="text-slate-500">
                      Unit {m.unitNumber}: {m.unitTitle}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase text-slate-600">
                    {m.material_type.replace("_", " ")}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatIST(m.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <SignedDownloadButton
                      bucket="study-materials"
                      recordId={m.id}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
