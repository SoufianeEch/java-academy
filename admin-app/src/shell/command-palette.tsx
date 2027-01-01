"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Moon, MessageSquareText, RefreshCw, User } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { invalidateQueries, peekQuery } from "@/core/query";
import { canSee, resetSession, useSession } from "@/core/use-session";
import { features } from "@/features/registry";

type UserRow = { email: string };
type ReviewRow = { id: string; message: string; email: string };

/** Ctrl/⌘ K: jump to any screen, run a global action, or find a user / review. */
export function CommandPalette() {
  const router = useRouter();
  const session = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const toggle = () => setOpen((o) => !o);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("admin:palette", toggle);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("admin:palette", toggle);
    };
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  // Data for search is read from the shared cache (no extra requests).
  const users = useMemo(() => (open ? peekQuery<{ users: UserRow[] }>("admin/users")?.users.slice(0, 300) ?? [] : []), [open]);
  const reviews = useMemo(() => (open ? peekQuery<{ reviews: ReviewRow[] }>("admin/reviews")?.reviews.slice(0, 300) ?? [] : []), [open]);

  async function logout() {
    setOpen(false);
    await fetch("/api/session", { method: "DELETE" });
    resetSession();
    toast.success("Déconnecté");
    router.replace("/login");
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Recherche" description="Aller à un écran, lancer une action ou trouver un utilisateur ou un avis.">
      <Command>
      <CommandInput placeholder="Aller à, action, e-mail, avis…" />
      <CommandList>
        <CommandEmpty>Aucun résultat.</CommandEmpty>
        <CommandGroup heading="Aller à">
          {features.filter((f) => canSee(f.permission, session)).map((f) => (
            <CommandItem key={f.id} value={`aller ${f.title} ${f.keywords?.join(" ") ?? ""}`} onSelect={() => go(`/${f.id}`)}>
              <f.icon /> {f.title}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Actions">
          <CommandItem value="actualiser tout rafraîchir" onSelect={() => { setOpen(false); invalidateQueries(""); }}>
            <RefreshCw /> Tout actualiser
          </CommandItem>
          <CommandItem value="thème clair sombre" onSelect={() => { setOpen(false); setTheme(resolvedTheme === "dark" ? "light" : "dark"); }}>
            <Moon /> Basculer le thème
          </CommandItem>
          <CommandItem value="déconnexion se déconnecter quitter" onSelect={() => void logout()}>
            <LogOut /> Se déconnecter
          </CommandItem>
        </CommandGroup>
        {users.length ? (
          <CommandGroup heading="Utilisateurs">
            {users.map((u) => (
              <CommandItem key={u.email} value={`utilisateur ${u.email}`} onSelect={() => go(`/users?q=${encodeURIComponent(u.email)}`)}>
                <User /> {u.email}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {reviews.length ? (
          <CommandGroup heading="Avis">
            {reviews.map((r) => (
              <CommandItem key={r.id} value={`avis ${r.message} ${r.email}`} onSelect={() => go(`/reviews?q=${encodeURIComponent(r.message.slice(0, 40))}`)}>
                <MessageSquareText /> <span className="palette-item__text">{r.message}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
      </Command>
    </CommandDialog>
  );
}
