"use client";

import { API_BASE_URL } from "@/lib/config";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, Loader2, PlugZap, Save, XCircle } from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Source = "admin" | "env" | "default" | "none";

interface Field {
  name: string;
  label: string;
  type: "text" | "secret" | "select" | "number" | "url";
  options?: string[];
  help?: string;
  env?: string;
  source: Source;
  configured: boolean;
  /** Saved value (secrets come back masked, e.g. "••••1234"). */
  value: string;
  /** Fallback from the server's environment (never for secrets). */
  envValue?: string;
}

interface Group {
  key: string;
  title: string;
  description: string;
  updatedAt: string | null;
  updatedBy: string | null;
  fields: Field[];
}

interface TestResult {
  ok: boolean;
  message: string;
}

const SOURCE_LABEL: Record<Source, string> = {
  admin: "Set here",
  env: "From server .env",
  default: "Default",
  none: "Not set",
};

const OPTION_LABEL: Record<string, string> = {
  sandbox: "Sandbox (test)",
  sslcommerz: "SSLCommerz",
  live: "Live",
};

export default function IntegrationsPage() {
  const { auth, getPermissionNames } = useAuth();
  const permissions = getPermissionNames();
  const canView = permissions.includes("view_settings");
  const canEdit = permissions.includes("update_settings");

  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Edited values per group: field -> value.
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [testEmailTo, setTestEmailTo] = useState("");

  const headers = useCallback(
    () => ({
      Authorization: `Bearer ${auth.accessToken}`,
      "Content-Type": "application/json",
    }),
    [auth.accessToken],
  );

  const applyGroups = (data: Group[]) => {
    setGroups(data);
    setDrafts(
      Object.fromEntries(
        data.map((g) => [g.key, Object.fromEntries(g.fields.map((f) => [f.name, f.value ?? ""]))]),
      ),
    );
  };

  const load = useCallback(async () => {
    if (!auth.accessToken) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/settings/integrations`, { headers: headers() });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Could not load settings");
      applyGroups(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load settings");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, headers]);

  useEffect(() => {
    if (canView) load();
    else setLoading(false);
  }, [canView, load]);

  const setValue = (group: string, field: string, value: string) =>
    setDrafts((d) => ({ ...d, [group]: { ...d[group], [field]: value } }));

  const changed = (g: Group) =>
    g.fields.some((f) => (drafts[g.key]?.[f.name] ?? "") !== (f.value ?? ""));

  const save = async (g: Group) => {
    setSaving(g.key);
    try {
      // Only send what changed; unchanged masked secrets stay as they are.
      const body = Object.fromEntries(
        g.fields
          .filter((f) => (drafts[g.key]?.[f.name] ?? "") !== (f.value ?? ""))
          .map((f) => [f.name, drafts[g.key]?.[f.name] ?? ""]),
      );
      const res = await fetch(`${API_BASE_URL}/settings/integrations/${g.key}`, {
        method: "PATCH",
        headers: headers(),
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Could not save");
      applyGroups(json.data);
      setResults((r) => {
        const next = { ...r };
        delete next[g.key];
        return next;
      });
      toast.success(`${g.title} saved`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(null);
    }
  };

  const test = async (g: Group) => {
    setTesting(g.key);
    try {
      const res = await fetch(`${API_BASE_URL}/settings/integrations/${g.key}/test`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify(g.key === "email" && testEmailTo ? { to: testEmailTo } : {}),
      });
      const json = await res.json();
      const result: TestResult = json.data ?? { ok: false, message: json.message || "Test failed" };
      setResults((r) => ({ ...r, [g.key]: result }));
    } catch {
      setResults((r) => ({ ...r, [g.key]: { ok: false, message: "Could not reach the API" } }));
    } finally {
      setTesting(null);
    }
  };

  // Permissions arrive with the role, a moment after the page loads.
  const roleLoading = !auth.roleData && !auth.roleError && !!auth.accessToken;

  if (!canView && !roleLoading) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Integrations</CardTitle>
            <CardDescription>You don&apos;t have permission to view integration settings.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading || roleLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Integrations</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Payment gateway, calls, file storage and email. Values saved here are used right away;
          leave a field empty to use the server&apos;s .env value. Secrets are stored encrypted and
          only shown masked.
        </p>
      </div>

      {error && (
        <Card>
          <CardContent className="py-4 flex items-center justify-between">
            <span className="text-sm text-destructive">{error}</span>
            <Button variant="outline" size="sm" onClick={load}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {groups.map((g) => {
        const result = results[g.key];
        return (
          <Card key={g.key}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle>{g.title}</CardTitle>
                  <CardDescription>{g.description}</CardDescription>
                </div>
                {g.updatedAt && (
                  <span className="text-xs text-muted-foreground">
                    Updated {new Date(g.updatedAt).toLocaleString()}
                    {g.updatedBy ? ` by ${g.updatedBy}` : ""}
                  </span>
                )}
              </div>
            </CardHeader>

            <CardContent className="grid gap-5 sm:grid-cols-2">
              {g.fields.map((f) => {
                const value = drafts[g.key]?.[f.name] ?? "";
                const id = `${g.key}-${f.name}`;
                return (
                  <div key={f.name} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={id}>{f.label}</Label>
                      <Badge variant={f.source === "none" ? "outline" : f.source === "admin" ? "default" : "secondary"}>
                        {SOURCE_LABEL[f.source]}
                      </Badge>
                    </div>
                    {f.type === "select" ? (
                      <Select
                        value={value || "__inherit"}
                        onValueChange={(v) => setValue(g.key, f.name, v === "__inherit" ? "" : v)}
                        disabled={!canEdit}
                      >
                        <SelectTrigger id={id} className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__inherit">
                            Use server default{f.envValue ? ` (${OPTION_LABEL[f.envValue] ?? f.envValue})` : ""}
                          </SelectItem>
                          {f.options?.map((o) => (
                            <SelectItem key={o} value={o}>
                              {OPTION_LABEL[o] ?? o}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={id}
                        type={f.type === "secret" ? "password" : f.type === "number" ? "number" : "text"}
                        autoComplete="off"
                        value={value}
                        disabled={!canEdit}
                        placeholder={
                          f.type === "secret"
                            ? f.configured
                              ? "Saved — type to replace"
                              : "Not set"
                            : f.envValue
                              ? `${f.envValue} (from .env)`
                              : ""
                        }
                        onFocus={(e) => {
                          // Replacing a secret starts from empty, not from the mask.
                          if (f.type === "secret" && value.startsWith("••••")) {
                            setValue(g.key, f.name, "");
                            e.currentTarget.value = "";
                          }
                        }}
                        onBlur={() => {
                          // Left empty without typing: keep the saved secret.
                          if (f.type === "secret" && value === "" && f.value.startsWith("••••")) {
                            setValue(g.key, f.name, f.value);
                          }
                        }}
                        onChange={(e) => setValue(g.key, f.name, e.target.value)}
                      />
                    )}
                    {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
                    {f.type === "secret" && canEdit && f.source === "admin" && (
                      <button
                        type="button"
                        className="text-xs text-muted-foreground underline"
                        onClick={() => setValue(g.key, f.name, "")}
                      >
                        Remove saved value{f.env ? ` (use ${f.env} from .env)` : ""}
                      </button>
                    )}
                  </div>
                );
              })}
            </CardContent>

            <CardFooter className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {g.key === "email" && (
                  <Input
                    className="w-64"
                    type="email"
                    placeholder={`Send test to (default: ${auth.user?.email ?? "you"})`}
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                  />
                )}
                <Button variant="outline" onClick={() => test(g)} disabled={!canEdit || testing === g.key || changed(g)}>
                  {testing === g.key ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <PlugZap className="h-4 w-4 mr-2" />
                  )}
                  Test {changed(g) ? "(save first)" : ""}
                </Button>
                {result && (
                  <span
                    className={`flex items-center gap-1 text-sm ${result.ok ? "text-green-600" : "text-destructive"}`}
                  >
                    {result.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {result.message}
                  </span>
                )}
              </div>
              {canEdit && (
                <Button onClick={() => save(g)} disabled={saving === g.key || !changed(g)}>
                  {saving === g.key ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save
                </Button>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
