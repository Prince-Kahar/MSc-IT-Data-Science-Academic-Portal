"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Loader2,
  CheckCircle2,
  Lock,
  PlayCircle,
  RotateCcw,
  FileText,
  FolderUp,
  Send,
  Archive,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createUnitAction,
  deleteLearningMaterialAction,
  deleteSyllabusAction,
  deleteTaskAction,
  deleteUnitAction,
  publishTaskAction,
  saveLearningMaterialAction,
  saveSyllabusMetadataAction,
  updateTaskStatusAction,
  updateUnitStatusAction,
} from "@/app/(faculty)/faculty/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import {
  DirectFileUploader,
  type UploadedFileMetadata,
} from "@/components/shared/direct-file-uploader";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { formatFileSize, formatIST } from "@/lib/utils";
import type {
  LearningMaterial,
  MaterialType,
  PracticalTask,
  SubjectUnit,
  SyllabusDocument,
  UnitStatus,
} from "@/types/database";

export function SubjectWorkspace({
  offeringId,
  syllabus,
  units,
  materials,
  tasks,
  enrollments,
}: {
  offeringId: string;
  syllabus: SyllabusDocument[];
  units: SubjectUnit[];
  materials: LearningMaterial[];
  tasks: Array<PracticalTask & { unit?: { id: string; unit_number: number; title: string; status: UnitStatus } | Array<{ id: string; unit_number: number; title: string; status: UnitStatus }> }>;
  enrollments: Array<{
    id: string;
    status: string;
    student?: { id: string; full_name: string; email: string } | Array<{ id: string; full_name: string; email: string }>;
  }>;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "units" | "syllabus" | "tasks" | "students"
  >("units");

  // Unit creation state
  const [unitNumber, setUnitNumber] = useState(units.length + 1);
  const [unitTitle, setUnitTitle] = useState("");
  const [unitDesc, setUnitDesc] = useState("");
  const [creatingUnit, setCreatingUnit] = useState(false);

  // Syllabus upload state
  const [sylTitle, setSylTitle] = useState("");
  const [sylVersion, setSylVersion] = useState("1.0");
  const [sylFile, setSylFile] = useState<UploadedFileMetadata | null>(null);
  const [sylUploaderKey, setSylUploaderKey] = useState(0);
  const [savingSyl, setSavingSyl] = useState(false);

  // Material upload state
  const [selectedUnitId, setSelectedUnitId] = useState(units[0]?.id ?? "");
  const effectiveUnitId = units.some((u) => u.id === selectedUnitId)
    ? selectedUnitId
    : (units[0]?.id ?? "");
  const [matTitle, setMatTitle] = useState("");
  const [matType, setMatType] = useState<MaterialType>("lecture_note");
  const [matFile, setMatFile] = useState<UploadedFileMetadata | null>(null);
  const [matUploaderKey, setMatUploaderKey] = useState(0);
  const [savingMat, setSavingMat] = useState(false);

  async function handleCreateUnit(e: React.FormEvent) {
    e.preventDefault();
    setCreatingUnit(true);
    const res = await createUnitAction({
      offeringId,
      unitNumber: Number(unitNumber),
      title: unitTitle,
      description: unitDesc,
    });
    setCreatingUnit(false);
    if (res.ok) {
      toast.success(res.message);
      setUnitTitle("");
      setUnitDesc("");
      setUnitNumber((n) => n + 1);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleUnitStatus(unitId: string, nextStatus: UnitStatus) {
    const res = await updateUnitStatusAction(unitId, nextStatus);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleSaveSyllabus(e: React.FormEvent) {
    e.preventDefault();
    if (!sylFile) {
      toast.error("Please upload a syllabus file first");
      return;
    }
    setSavingSyl(true);
    const res = await saveSyllabusMetadataAction({
      offeringId,
      title: sylTitle,
      version: sylVersion,
      ...sylFile,
    });
    setSavingSyl(false);
    if (res.ok) {
      toast.success(res.message);
      setSylTitle("");
      setSylFile(null);
      setSylUploaderKey((k) => k + 1);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleSaveMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!matFile || !effectiveUnitId) {
      toast.error("Select a unit and upload a study material file first");
      return;
    }
    setSavingMat(true);
    const res = await saveLearningMaterialAction({
      offeringId,
      unitId: effectiveUnitId,
      title: matTitle.trim() || matFile.fileName.replace(/\.[^.]+$/, ""),
      materialType: matType,
      ...matFile,
    });
    setSavingMat(false);
    if (res.ok) {
      toast.success(res.message);
      setMatTitle("");
      setMatFile(null);
      setMatUploaderKey((k) => k + 1);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handlePublishTask(taskId: string) {
    const res = await publishTaskAction(taskId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleTaskStatus(taskId: string, next: "closed" | "archived") {
    const res = await updateTaskStatusAction(taskId, next);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDeleteUnit(unitId: string, title: string) {
    if (!window.confirm(`Delete unit "${title}"?`)) return;
    const res = await deleteUnitAction(unitId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDeleteMaterial(materialId: string, title: string) {
    if (!window.confirm(`Delete study material "${title}"?`)) return;
    const res = await deleteLearningMaterialAction(materialId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDeleteSyllabus(syllabusId: string, title: string) {
    if (!window.confirm(`Delete syllabus "${title}"?`)) return;
    const res = await deleteSyllabusAction(syllabusId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDeleteTask(taskId: string, title: string) {
    if (!window.confirm(`Delete practical "${title}"?`)) return;
    const res = await deleteTaskAction(taskId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  const tabs = [
    { id: "units", label: `Units & Materials (${units.length})` },
    { id: "tasks", label: `Practicals (${tasks.length})` },
    { id: "syllabus", label: `Syllabus (${syllabus.length})` },
    { id: "students", label: `Enrolled Students (${enrollments.length})` },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "units" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Add Academic Unit</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateUnit} className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label>Unit #</Label>
                      <Input
                        type="number"
                        min={1}
                        required
                        value={unitNumber}
                        onChange={(e) => setUnitNumber(Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <Label>Unit Title</Label>
                      <Input
                        required
                        placeholder="Unit 1: Foundations & Architecture"
                        value={unitTitle}
                        onChange={(e) => setUnitTitle(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Description (Optional)</Label>
                    <Textarea
                      placeholder="Topics covered in this unit..."
                      value={unitDesc}
                      onChange={(e) => setUnitDesc(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={creatingUnit}>
                    {creatingUnit ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    <span>Create Unit</span>
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>Upload Unit Learning Material</CardTitle>
                <Link
                  href="/faculty/materials"
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Share across multiple subjects →
                </Link>
              </CardHeader>
              <CardContent>
                {units.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Create an academic unit first before uploading study materials.
                  </p>
                ) : (
                  <form onSubmit={handleSaveMaterial} className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Target Unit</Label>
                        <Select
                          required
                          value={effectiveUnitId}
                          onChange={(e) => setSelectedUnitId(e.target.value)}
                        >
                          {units.map((u) => (
                            <option key={u.id} value={u.id}>
                              Unit {u.unit_number}: {u.title}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>Material Type</Label>
                        <Select
                          value={matType}
                          onChange={(e) => setMatType(e.target.value as MaterialType)}
                        >
                          <option value="lecture_note">Lecture Note</option>
                          <option value="pdf">PDF Document</option>
                          <option value="ppt">Presentation (PPT/PPTX)</option>
                          <option value="reference">Reference Material</option>
                          <option value="code_sample">Code Sample</option>
                          <option value="other">Other</option>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Material Title</Label>
                      <Input
                        required
                        placeholder="Week 1 Lecture Slides"
                        value={matTitle}
                        onChange={(e) => setMatTitle(e.target.value)}
                      />
                    </div>
                    <DirectFileUploader
                      key={matUploaderKey}
                      bucket="study-materials"
                      offeringId={offeringId}
                      unitId={effectiveUnitId}
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt,.csv,.md,.json"
                      label="Upload PDF, PPT, Notes, or Archive"
                      helperText="Max 50 MB · Stored privately for enrolled students"
                      onUploaded={(files) => {
                        const uploaded = files[0] ?? null;
                        setMatFile(uploaded);
                        if (uploaded && !matTitle.trim()) {
                          setMatTitle(uploaded.fileName.replace(/\.[^.]+$/, ""));
                        }
                      }}
                    />
                    <Button type="submit" disabled={savingMat || !matFile}>
                      {savingMat ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <FolderUp className="h-4 w-4" />
                      )}
                      <span>Publish Material</span>
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {units.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-sm text-slate-500">
                  No units created for this subject offering yet.
                </CardContent>
              </Card>
            ) : (
              units.map((unit) => {
                const unitMaterials = materials.filter((m) => m.unit_id === unit.id);
                const unitTasks = tasks.filter((t) => t.unit_id === unit.id);
                const hasPublishedTasks = unitTasks.some(
                  (t) => t.status === "published"
                );
                const isCompleted = unit.status === "completed";

                return (
                  <Card key={unit.id}>
                    <CardContent className="p-5 space-y-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                              UNIT {unit.unit_number}
                            </span>
                            <Link
                              href={`/faculty/units/${unit.id}`}
                              className="text-base font-semibold text-slate-900 hover:text-blue-600"
                            >
                              {unit.title}
                            </Link>
                            <StatusBadge status={unit.status} />
                          </div>
                          {unit.description && (
                            <p className="text-sm text-slate-600">{unit.description}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {unit.status === "not_started" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleUnitStatus(unit.id, "in_progress")
                              }
                            >
                              <PlayCircle className="h-3.5 w-3.5 text-blue-600" />
                              <span>Start Teaching</span>
                            </Button>
                          )}
                          {unit.status !== "completed" && (
                            <Button
                              size="sm"
                              onClick={() => handleUnitStatus(unit.id, "completed")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Mark Unit Completed</span>
                            </Button>
                          )}
                          {isCompleted && !hasPublishedTasks && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleUnitStatus(unit.id, "in_progress")
                              }
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reopen Unit</span>
                            </Button>
                          )}
                          {isCompleted ? (
                            <Link
                              href={`/faculty/practicals/create?offeringId=${offeringId}&unitId=${unit.id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Create Practical</span>
                            </Link>
                          ) : (
                            <span
                              title="Complete this unit to unlock practical creation"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>Complete Unit to Unlock Practical</span>
                            </span>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteUnit(unit.id, unit.title)}
                            title="Delete unit"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>

                      {unitMaterials.length > 0 && (
                        <div className="border-t border-slate-100 pt-3 space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Learning Materials ({unitMaterials.length})
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {unitMaterials.map((mat) => (
                              <div
                                key={mat.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-800 truncate">
                                    {mat.title}
                                  </p>
                                  <p className="text-slate-500 truncate">
                                    {mat.file_name} · {formatFileSize(mat.file_size_bytes)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <SignedDownloadButton
                                    bucket="study-materials"
                                    recordId={mat.id}
                                    label="View"
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleDeleteMaterial(mat.id, mat.title)}
                                    title="Delete material"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {activeTab === "tasks" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              href={`/faculty/practicals/create?offeringId=${offeringId}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              <span>Create Practical Assignment</span>
            </Link>
          </div>
          {tasks.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500">
                No practical tasks created yet. Complete a unit first to create a
                practical.
              </CardContent>
            </Card>
          ) : (
            tasks.map((task) => {
              const unitObj = Array.isArray(task.unit) ? task.unit[0] : task.unit;
              return (
                <Card key={task.id}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900">
                          {task.title}
                        </h3>
                        <StatusBadge status={task.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        Unit {unitObj?.unit_number}: {unitObj?.title} · Max Marks:{" "}
                        {task.max_marks} · Due: {formatIST(task.due_at)} IST
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {task.status === "draft" && (
                        <Button
                          size="sm"
                          onClick={() => handlePublishTask(task.id)}
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Publish Now</span>
                        </Button>
                      )}
                      {task.status === "published" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTaskStatus(task.id, "closed")}
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Close Task</span>
                        </Button>
                      )}
                      <Link
                        href={`/faculty/submissions?taskId=${task.id}`}
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View Submissions
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteTask(task.id, task.title)}
                        title="Delete practical"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {activeTab === "syllabus" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Upload Official Syllabus</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSyllabus} className="space-y-3.5">
                <div className="space-y-1">
                  <Label>Syllabus Title</Label>
                  <Input
                    required
                    placeholder="2026-2027 Approved Syllabus"
                    value={sylTitle}
                    onChange={(e) => setSylTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Version</Label>
                  <Input
                    required
                    value={sylVersion}
                    onChange={(e) => setSylVersion(e.target.value)}
                  />
                </div>
                <DirectFileUploader
                  key={sylUploaderKey}
                  bucket="syllabus"
                  offeringId={offeringId}
                  accept=".pdf,.doc,.docx"
                  label="Upload Syllabus PDF/DOCX"
                  helperText="Max 25 MB"
                  onUploaded={(files) => {
                    const uploaded = files[0] ?? null;
                    setSylFile(uploaded);
                    if (uploaded && !sylTitle.trim()) {
                      setSylTitle(uploaded.fileName.replace(/\.[^.]+$/, ""));
                    }
                  }}
                />
                <Button type="submit" className="w-full" disabled={savingSyl || !sylFile}>
                  {savingSyl ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  <span>Save Syllabus</span>
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-2 space-y-3">
            {syllabus.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-sm text-slate-500">
                  No syllabus documents uploaded yet.
                </CardContent>
              </Card>
            ) : (
              syllabus.map((doc) => (
                <Card key={doc.id}>
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {doc.title} (v{doc.version})
                      </p>
                      <p className="text-xs text-slate-500">
                        {doc.file_name} · {formatFileSize(doc.file_size_bytes)} ·{" "}
                        {formatIST(doc.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <SignedDownloadButton bucket="syllabus" recordId={doc.id} />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteSyllabus(doc.id, doc.title)}
                        title="Delete syllabus"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "students" && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Enrollment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                    No students enrolled in this offering yet.
                  </td>
                </tr>
              ) : (
                enrollments.map((e) => {
                  const st = Array.isArray(e.student) ? e.student[0] : e.student;
                  return (
                    <tr key={e.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {st?.full_name ?? "Student"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{st?.email ?? "—"}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={e.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
