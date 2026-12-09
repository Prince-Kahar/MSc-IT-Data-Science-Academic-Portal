"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderUp, Loader2, CheckSquare, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteLearningMaterialAction,
  saveCommonLearningMaterialsAction,
} from "@/app/(faculty)/faculty/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DirectFileUploader,
  type UploadedFileMetadata,
} from "@/components/shared/direct-file-uploader";
import type { MaterialType } from "@/types/database";

export interface FacultyOfferingOption {
  offeringId: string;
  subjectCode: string;
  subjectTitle: string;
  cohortName: string;
  units: Array<{
    id: string;
    unit_number: number;
    title: string;
  }>;
}

export function CommonMaterialsUploader({
  offerings,
}: {
  offerings: FacultyOfferingOption[];
}) {
  const router = useRouter();
  const [selectedOfferingIds, setSelectedOfferingIds] = useState<string[]>(
    offerings.length > 0 ? [offerings[0].offeringId] : []
  );
  const [unitByOffering, setUnitByOffering] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const off of offerings) {
      if (off.units[0]?.id) {
        map[off.offeringId] = off.units[0].id;
      }
    }
    return map;
  });
  const [autoCreateUnit, setAutoCreateUnit] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [materialType, setMaterialType] = useState<MaterialType>("pdf");
  const [file, setFile] = useState<UploadedFileMetadata | null>(null);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [busy, setBusy] = useState(false);

  const allSelected =
    offerings.length > 0 && selectedOfferingIds.length === offerings.length;

  function toggleOffering(offeringId: string) {
    setSelectedOfferingIds((prev) =>
      prev.includes(offeringId)
        ? prev.filter((id) => id !== offeringId)
        : [...prev, offeringId]
    );
  }

  function selectAll() {
    setSelectedOfferingIds(offerings.map((o) => o.offeringId));
  }

  function clearAll() {
    setSelectedOfferingIds([]);
  }

  const primaryOfferingId = selectedOfferingIds[0] ?? offerings[0]?.offeringId;
  const primaryUnitId = primaryOfferingId ? unitByOffering[primaryOfferingId] : undefined;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedOfferingIds.length === 0) {
      toast.error("Select at least one subject");
      return;
    }
    if (!file) {
      toast.error("Upload a PDF or study material file first");
      return;
    }

    setBusy(true);
    const res = await saveCommonLearningMaterialsAction({
      targets: selectedOfferingIds.map((id) => ({
        offeringId: id,
        unitId: unitByOffering[id],
      })),
      autoCreateUnitIfMissing: autoCreateUnit,
      title: title.trim() || file.fileName.replace(/\.[^.]+$/, ""),
      description,
      materialType,
      ...file,
    });
    setBusy(false);

    if (res.ok) {
      toast.success(res.message);
      setTitle("");
      setDescription("");
      setFile(null);
      setUploaderKey((k) => k + 1);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  if (offerings.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Upload Notes (Single, Multiple, or All Subjects)</CardTitle>
          <p className="text-xs text-slate-500 mt-1">
            Share unit notes or common study materials across one, several, or all
            of your assigned subjects in a single upload.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={allSelected ? "secondary" : "outline"}
            onClick={allSelected ? clearAll : selectAll}
          >
            {allSelected ? (
              <CheckSquare className="h-3.5 w-3.5 text-blue-600" />
            ) : (
              <Square className="h-3.5 w-3.5" />
            )}
            <span>
              {allSelected
                ? "All Subjects Selected"
                : `Select All Subjects (${offerings.length})`}
            </span>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>
              Target Subjects ({selectedOfferingIds.length} of {offerings.length}{" "}
              selected)
            </Label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {offerings.map((off) => {
                const checked = selectedOfferingIds.includes(off.offeringId);
                return (
                  <div
                    key={off.offeringId}
                    className={`rounded-lg border p-3 transition-colors ${
                      checked
                        ? "border-blue-300 bg-blue-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOffering(off.offeringId)}
                        className="mt-1"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {off.subjectCode} — {off.subjectTitle}
                        </p>
                        <p className="text-xs text-slate-500">{off.cohortName}</p>
                      </div>
                    </label>

                    {checked && (
                      <div className="mt-2.5 pl-6">
                        {off.units.length > 0 ? (
                          <Select
                            value={unitByOffering[off.offeringId] ?? off.units[0].id}
                            onChange={(e) =>
                              setUnitByOffering((prev) => ({
                                ...prev,
                                [off.offeringId]: e.target.value,
                              }))
                            }
                            className="h-8 text-xs"
                          >
                            {off.units.map((u) => (
                              <option key={u.id} value={u.id}>
                                Unit {u.unit_number}: {u.title}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <p className="text-[11px] text-amber-700">
                            {autoCreateUnit
                              ? "No units yet — Unit 1 (General & Common Notes) will be created automatically."
                              : "No units created in this subject yet."}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoCreateUnit}
                onChange={(e) => setAutoCreateUnit(e.target.checked)}
              />
              <span>
                Auto-create &ldquo;Unit 1: General &amp; Common Notes&rdquo; for
                selected subjects that have no units yet
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="common-mat-title">Material Title</Label>
              <Input
                id="common-mat-title"
                required
                placeholder="e.g., Unit 1 Complete Notes (PDF)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="common-mat-type">Material Type</Label>
              <Select
                id="common-mat-type"
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value as MaterialType)}
              >
                <option value="pdf">PDF Document</option>
                <option value="lecture_note">Lecture Note</option>
                <option value="ppt">Presentation (PPT/PPTX)</option>
                <option value="reference">Reference Material</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="common-mat-desc">Description (Optional)</Label>
            <Textarea
              id="common-mat-desc"
              placeholder="Brief notes or instructions for students..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {primaryOfferingId && (
            <DirectFileUploader
              key={uploaderKey}
              bucket="study-materials"
              offeringId={primaryOfferingId}
              unitId={primaryUnitId}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt,.csv,.md,.json"
              label="Upload PDF, PPT, Notes, or Archive"
              helperText="Max 50 MB · Stored privately and shared with all selected subjects"
              onUploaded={(files) => {
                const uploaded = files[0] ?? null;
                setFile(uploaded);
                if (uploaded && !title.trim()) {
                  setTitle(uploaded.fileName.replace(/\.[^.]+$/, ""));
                }
              }}
            />
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={busy || !file || selectedOfferingIds.length === 0}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FolderUp className="h-4 w-4" />
              )}
              <span>
                Publish to {selectedOfferingIds.length} Subject
                {selectedOfferingIds.length === 1 ? "" : "s"}
              </span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function DeleteMaterialButton({
  materialId,
  title,
}: {
  materialId: string;
  title: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`Delete study material "${title}"?`)) return;
    setBusy(true);
    const res = await deleteLearningMaterialAction(materialId);
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={handleDelete}
      title="Delete material"
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5 text-red-600" />
      )}
    </Button>
  );
}
