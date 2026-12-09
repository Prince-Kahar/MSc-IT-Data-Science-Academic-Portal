"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { studentRegistrationSchema } from "@/lib/validations/schemas";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import type { z } from "zod";

type RegisterValues = z.infer<typeof studentRegistrationSchema>;

interface ProgramOption {
  id: string;
  code: string;
  name: string;
}

interface CohortOption {
  id: string;
  program_id: string;
  name: string;
  admission_year: number;
}

export function RegisterForm() {
  const router = useRouter();
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [cohorts, setCohorts] = useState<CohortOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(studentRegistrationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      programId: "",
      cohortId: "",
      password: "",
      confirmPassword: "",
    },
  });

  const selectedProgramId = useWatch({ control, name: "programId" });

  useEffect(() => {
    let active = true;
    fetch("/api/public/registration-options")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setConfigured(Boolean(data.configured));
        setPrograms(data.programs ?? []);
        setCohorts(data.cohorts ?? []);
      })
      .catch(() => {
        if (active) setConfigured(false);
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCohorts = useMemo(
    () => cohorts.filter((c) => c.program_id === selectedProgramId),
    [cohorts, selectedProgramId]
  );

  async function onSubmit(values: RegisterValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/public/register-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        setServerError(payload.error ?? "Registration failed");
        return;
      }

      // Sign in directly (no email sent) so the student lands on /pending-approval
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: values.email.toLowerCase(),
        password: values.password,
      });

      toast.success(
        payload.message ??
          "Registration submitted! Awaiting administrator approval."
      );

      if (signInError) {
        router.push("/login");
      } else {
        router.push("/pending-approval");
      }
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Registration failed"
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {!configured && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Supabase is not configured yet. Set{" "}
            <code className="font-mono">.env.local</code> and run the database
            migrations to enable student registration.
          </span>
        </div>
      )}

      {configured && !loadingOptions && (programs.length === 0 || cohorts.length === 0) && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1.5">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-medium">
                No active admission batches are open yet.
              </p>
              <p className="text-amber-800 mt-0.5">
                An administrator must sign in and run{" "}
                <strong>Quick Setup</strong> (or create an Admission Batch)
                before new students can register.
              </p>
              <Link
                href="/login"
                className="mt-1.5 inline-block font-semibold text-amber-900 underline hover:text-amber-700"
              >
                Go to Administrator Sign In →
              </Link>
            </div>
          </div>
        </div>
      )}

      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          placeholder="e.g., Aarav Sharma"
          {...register("fullName")}
        />
        {errors.fullName && (
          <p className="text-xs text-red-600">{errors.fullName.message}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="aarav@example.edu"
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Contact number</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+91 98765 43210"
            {...register("phone")}
          />
          {errors.phone && (
            <p className="text-xs text-red-600">{errors.phone.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="programId">Programme</Label>
          <Select
            id="programId"
            disabled={loadingOptions || programs.length === 0}
            {...register("programId", {
              onChange: () => setValue("cohortId", ""),
            })}
          >
            <option value="">
              {loadingOptions ? "Loading programmes..." : "Select programme"}
            </option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          {errors.programId && (
            <p className="text-xs text-red-600">{errors.programId.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cohortId">Admission Batch</Label>
          <Select
            id="cohortId"
            disabled={!selectedProgramId || filteredCohorts.length === 0}
            {...register("cohortId")}
          >
            <option value="">
              {!selectedProgramId
                ? "Select programme first"
                : filteredCohorts.length === 0
                  ? "No active batches configured"
                  : "Select batch"}
            </option>
            {filteredCohorts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.admission_year})
              </option>
            ))}
          </Select>
          {errors.cohortId && (
            <p className="text-xs text-red-600">{errors.cohortId.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Minimum 8 characters"
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Re-enter password"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-red-600">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Public registration creates student accounts only. No email verification
        link is required — your portal access unlocks immediately once an
        administrator approves your batch enrollment.
      </p>

      <Button
        type="submit"
        className="w-full"
        disabled={
          isSubmitting ||
          !configured ||
          programs.length === 0 ||
          cohorts.length === 0
        }
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>Register as Student</span>
      </Button>

      <div className="border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Sign in
        </Link>
      </div>
    </form>
  );
}
