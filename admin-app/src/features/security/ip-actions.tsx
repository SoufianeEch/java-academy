"use client";

import { useState } from "react";
import { ShieldBan, Tag } from "lucide-react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/core/api";
import { act } from "@/core/notify";
import { invalidateQueries } from "@/core/query";

const PRESETS = ["Université", "Cybercafé", "Bot", "Équipe", "VPN"];

/** Label + block actions for one IP fingerprint. Used by every IP table of the security screen. */
export function IpActions({ ipHash, label }: { ipHash: string; label?: string }) {
  return (
    <div className="security-actions">
      <IpLabelDialog ipHash={ipHash} current={label ?? ""} />
      <ConfirmAction
        trigger={<Button variant="ghost" size="icon-sm" aria-label={`Bloquer l'IP ${ipHash}`}><ShieldBan /></Button>}
        title="Bloquer cette adresse IP ?"
        description={`Toutes les requêtes venant de ${ipHash} seront refusées.`}
        confirmLabel="Bloquer"
        onConfirm={async () => { if (await act(() => api.post("admin/block", { type: "ip", value: ipHash, reason: "Bloquée depuis Sécurité" }), "IP bloquée")) invalidateQueries("admin/"); }}
      />
    </div>
  );
}

function IpLabelDialog({ ipHash, current }: { ipHash: string; current: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(current);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act(() => api.post("admin/ip-label", { ipHash, label: value.trim() }), value.trim() ? "Étiquette enregistrée" : "Étiquette retirée")) {
      setOpen(false);
      invalidateQueries("admin/");
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setValue(current); }}>
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Étiqueter l'IP ${ipHash}`} />}><Tag /></DialogTrigger>
      <DialogContent>
        <form className="label-dialog__form" onSubmit={save}>
          <DialogHeader>
            <DialogTitle>Étiqueter une adresse IP</DialogTitle>
            <DialogDescription>Un nom lisible pour <span className="security-ip__hash">{ipHash}</span> (visible dans toute la console).</DialogDescription>
          </DialogHeader>
          <Label htmlFor="ip-label-input" className="visually-hidden">Étiquette</Label>
          <Input id="ip-label-input" autoFocus maxLength={40} placeholder="ex. Université" value={value} onChange={(e) => setValue(e.target.value)} />
          <div className="label-dialog__presets">
            {PRESETS.map((p) => <Button key={p} type="button" variant="outline" size="xs" onClick={() => setValue(p)}>{p}</Button>)}
          </div>
          <DialogFooter>
            {current ? <Button type="button" variant="ghost" onClick={() => setValue("")}>Retirer</Button> : null}
            <Button type="submit">Enregistrer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
