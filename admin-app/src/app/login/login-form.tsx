"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetSession } from "@/core/use-session";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Target = { id: string; label: string };

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [targets, setTargets] = useState<Target[]>([]);
  const [target, setTarget] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { targets: Target[]; target: string }) => {
        setTargets(d.targets);
        setTarget(d.target);
      })
      .catch(() => setError("Impossible de joindre la console."));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password, target }),
    }).catch(() => null);
    const data = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : { error: "Console injoignable." };
    if (res?.ok) {
      const next = params.get("next");
      resetSession();
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    } else {
      setError(data.error ?? "Connexion refusée.");
      setBusy(false);
    }
  }

  return (
    <Card className="login-card">
      <CardHeader>
        <CardTitle className="login-card__title">Learn Academy Admin</CardTitle>
        <CardDescription>Accès sécurisé par rôle</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="login-form" noValidate>
          {targets.length > 1 ? (
            <div className="login-form__field">
              <Label htmlFor="target">Serveur cible</Label>
              <Select value={target} onValueChange={(v) => setTarget(String(v))} items={Object.fromEntries(targets.map((t) => [t.id, t.label]))}>
                <SelectTrigger id="target" className="login-form__control"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {targets.map((t) => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="login-form__field">
            <Label htmlFor="username">Identifiant</Label>
            <Input id="username" autoComplete="username" autoFocus required value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="login-form__field">
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error ? <p role="alert" className="login-form__error">{error}</p> : null}
          <Button type="submit" className="login-form__control" disabled={busy || !username || !password}>
            {busy ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
