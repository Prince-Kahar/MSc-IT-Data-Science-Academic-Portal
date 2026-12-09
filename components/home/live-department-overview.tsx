"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  GitBranch,
  GraduationCap,
  Layers,
  Loader2,
  Megaphone,
  RefreshCw,
  Users,
} from "lucide-react";
import type { PublicPortalOverview } from "@/services/academics/public-overview.service";
import { formatIST, formatISTDate } from "@/lib/utils";

export function LiveDepartmentSkeleton() {
  return (
    <section
      aria-label="Loading live academic data"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Fetching live department data...</span>
            </div>
            <div className="h-6 w-64 animate-pulse rounded-lg bg-slate-200" />
          </div>
          <div className="h-9 w-36 animate-pulse rounded-xl bg-slate-100" />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-2"
            >
              <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
              <div className="h-7 w-12 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" />
                <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
              </div>
              <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
              <div className="flex flex-wrap gap-2 pt-1">
                <div className="h-6 w-24 animate-pulse rounded-md bg-slate-200" />
                <div className="h-6 w-28 animate-pulse rounded-md bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LiveDepartmentOverview({
  initialData,
}: {
  initialData: PublicPortalOverview;
}) {
  const [data, setData] = useState<PublicPortalOverview>(initialData);
  const [refreshing, setRefreshing] = useState(false);

  const refreshLive = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/public/portal-overview?ts=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const next = (await res.json()) as PublicPortalOverview;
        setData(next);
      }
    } catch {
      // Keep last known good snapshot on transient network hiccups
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshLive();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLive();
      }
    }, 60_000);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [refreshLive]);

  const metrics = [
    {
      label: "Active Programmes",
      value: data.counts.activePrograms,
      total: data.counts.programs,
      icon: GraduationCap,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Subjects",
      value: data.counts.subjects,
      icon: BookOpen,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Active Offerings",
      value: data.counts.offerings,
      icon: GitBranch,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Admission Batches",
      value: data.counts.batches,
      icon: Layers,
      color: "text-violet-600 bg-violet-50",
    },
    {
      label: "Active Faculty",
      value: data.counts.faculty,
      icon: Users,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Approved Students",
      value: data.counts.students,
      icon: Users,
      color: "text-slate-700 bg-slate-100",
    },
  ];

  return (
    <section
      id="live-directory"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
    >
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Database Snapshot
              </span>
              {data.currentAcademicYear && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-blue-200/80">
                  <CalendarDays className="h-3 w-3" />
                  Academic Year {data.currentAcademicYear.label}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Live Department Programmes &amp; Subjects
            </h2>
            <p className="text-xs text-slate-500">
              {refreshing ? (
                <span className="inline-flex items-center gap-1.5 text-blue-600 font-medium">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Syncing real-time records...
                </span>
              ) : (
                <>
                  Fetched directly from PostgreSQL · Updated{" "}
                  {formatIST(data.fetchedAt, { timeStyle: "medium" })} IST
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshLive()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer sm:self-auto"
          >
            {refreshing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{refreshing ? "Refreshing..." : "Refresh Live Data"}</span>
          </button>
        </div>

        {/* Live Counts Strip */}
        <div
          className={`mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 transition-opacity ${
            refreshing ? "opacity-60" : "opacity-100"
          }`}
        >
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500">
                    {metric.label}
                  </span>
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${metric.color}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {metric.value}
                  </span>
                  {"total" in metric &&
                  typeof metric.total === "number" &&
                  metric.total > metric.value ? (
                    <span className="text-xs text-slate-400">
                      / {metric.total} total
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Dynamic Programmes & Subjects */}
        {!data.configured ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Department directory will populate automatically once database
            environment settings are connected.
          </div>
        ) : data.programs.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No programmes configured yet. Sign in as Administrator to create
            programmes and subjects.
          </div>
        ) : (
          <div
            className={`mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3 transition-opacity ${
              refreshing ? "opacity-60" : "opacity-100"
            }`}
          >
            {data.programs.map((program) => (
              <div
                key={program.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-700 ring-1 ring-blue-200/80">
                      {program.code}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        program.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {program.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    {program.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {program.duration_semesters}{" "}
                    {program.duration_semesters === 1 ? "Semester" : "Semesters"} ·{" "}
                    {program.cohorts_count} Active{" "}
                    {program.cohorts_count === 1 ? "Batch" : "Batches"}
                  </p>

                  <div className="mt-4 border-t border-slate-200/70 pt-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span>Subjects ({program.subjects_count})</span>
                      <span>{program.offerings_count} active offerings</span>
                    </div>

                    {program.subjects.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-400">
                        No subjects added yet.
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {program.subjects.slice(0, 6).map((subject) => (
                          <span
                            key={subject.id}
                            title={`${subject.code} — ${subject.title} (${subject.credits} Credits)`}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ring-1 ${
                              subject.has_active_offering
                                ? "bg-white text-slate-800 ring-slate-200"
                                : "bg-slate-100/70 text-slate-500 ring-slate-200/70"
                            }`}
                          >
                            <span className="font-mono text-[10px] text-blue-600">
                              {subject.code}
                            </span>
                            <span className="max-w-[130px] truncate">
                              {subject.title}
                            </span>
                          </span>
                        ))}
                        {program.subjects.length > 6 && (
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
                            +{program.subjects.length - 6} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Latest Global Announcements */}
        {data.announcements.length > 0 && (
          <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
                <Megaphone className="h-4 w-4" />
                <span>Department Notices</span>
              </div>
              <Link
                href="/login"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Sign in to read full announcements →
              </Link>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {data.announcements.map((notice) => (
                <div
                  key={notice.id}
                  className="rounded-xl border border-blue-100 bg-white px-3.5 py-2.5"
                >
                  <p className="truncate text-xs font-medium text-slate-900">
                    {notice.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {formatISTDate(notice.created_at)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
