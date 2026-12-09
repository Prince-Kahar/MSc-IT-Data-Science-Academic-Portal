"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Loader2, ShieldOff, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createFacultyAccountAction,
  deleteUserAccountAction,
  toggleAccountStatusAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";

interface FacultyRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  account_status: string;
  assignments?: Array<{
    id: string;
    offering?: {
      subject?: { code?: string; title?: string } | Array<{ code?: string; title?: string }>;
      cohort?: { name?: string } | Array<{ name?: string }>;
    } | Array<{
      subject?: { code?: string; title?: string } | Array<{ code?: string; title?: string }>;
      cohort?: { name?: string } | Array<{ name?: string }>;
    }>;
  }>;
}

export function FacultyManager({ faculty }: { faculty: FacultyRow[] }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await createFacultyAccountAction({
      fullName,
      email,
      phone,
      temporaryPassword,
    });
    setSubmitting(false);

    if (res.ok) {
      toast.success(res.message);
      setFullName("");
      setEmail("");
      setPhone("");
      setTemporaryPassword("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleToggle(id: string, current: string) {
    const next = current === "suspended" ? "active" : "suspended";
    const res = await toggleAccountStatusAction(id, next);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete faculty account "${name}"? This cannot be undone.`)) {
      return;
    }
    const res = await deleteUserAccountAction(id);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1 h-fit">
        <CardHeader>
          <CardTitle>Provision Faculty Account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="fac-name">Full Name</Label>
              <Input
                id="fac-name"
                required
                placeholder="Dr. Meera Kulkarni"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fac-email">Email</Label>
              <Input
                id="fac-email"
                type="email"
                required
                placeholder="meera.kulkarni@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fac-phone">Phone (Optional)</Label>
              <Input
                id="fac-phone"
                placeholder="+91 98765 00000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fac-pass">Temporary Password</Label>
              <Input
                id="fac-pass"
                type="password"
                required
                minLength={8}
                placeholder="Min 8 characters"
                value={temporaryPassword}
                onChange={(e) => setTemporaryPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>Create Faculty Account</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Faculty Member</th>
              <th className="px-4 py-3">Assigned Offerings</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {faculty.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No faculty accounts provisioned yet.
                </td>
              </tr>
            ) : (
              faculty.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{f.full_name}</p>
                    <p className="text-xs text-slate-500">
                      {f.email} {f.phone ? `· ${f.phone}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {(f.assignments ?? []).length === 0
                      ? "Unassigned"
                      : (f.assignments ?? []).map((a) => {
                          const off = Array.isArray(a.offering)
                            ? a.offering[0]
                            : a.offering;
                          const subj = Array.isArray(off?.subject)
                            ? off?.subject[0]
                            : off?.subject;
                          return (
                            <span
                              key={a.id}
                              className="mr-1.5 mb-1 inline-block rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700"
                            >
                              {subj?.code ?? "Subject"}
                            </span>
                          );
                        })}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={f.account_status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggle(f.id, f.account_status)}
                      >
                        {f.account_status === "suspended" ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Reactivate</span>
                          </>
                        ) : (
                          <>
                            <ShieldOff className="h-3.5 w-3.5 text-red-600" />
                            <span>Suspend</span>
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(f.id, f.full_name)}
                        title="Delete faculty account"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        <span>Delete</span>
                      </Button>
                    </div>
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
