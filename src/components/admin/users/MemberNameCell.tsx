"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { renameMember } from "@/app/admin/(protected)/utilisateurs/actions";

/* ============================================================
   Un membre dans la liste : monogramme, prénom et nom, adresse.

   Le nom se corrige SUR PLACE, dans la ligne : deux champs à la place
   du texte, Entrée pour enregistrer, Échap pour renoncer. Pas de
   fenêtre au milieu de l'écran pour changer deux mots.

   Un compte créé avant que le prénom et le nom ne soient demandés n'a
   qu'un nom affiché (souvent le début de son adresse) : on le montre
   tel quel, avec une invitation discrète à le compléter.
   ============================================================ */

/** Monogramme d'avatar (2 lettres) : initiales du prénom et du nom. */
function monogram(firstName: string, lastName: string, fallback: string): string {
  if (firstName && lastName) return `${firstName[0]}${lastName[0]}`.toUpperCase();
  const parts = fallback.split(/[\s._-]+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`
      : (parts[0]?.slice(0, 2) ?? "");
  return letters.toUpperCase() || "?";
}

export default function MemberNameCell({
  userId,
  email,
  displayName,
  firstName,
  lastName,
  isSelf,
}: {
  userId: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  isSelf: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const [pending, start] = useTransition();

  const complete = Boolean(firstName && lastName);
  const shownName = complete ? `${firstName} ${lastName}` : displayName;

  const open = () => {
    setFirst(firstName);
    setLast(lastName);
    setEditing(true);
  };

  const save = () =>
    start(async () => {
      const result = await renameMember(userId, first, last);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setEditing(false);
    });

  const avatar = (
    <span
      aria-hidden
      className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-[11px] font-semibold text-primary ring-1 ring-inset ring-primary/15"
    >
      {monogram(firstName, lastName, displayName)}
    </span>
  );

  if (editing) {
    return (
      <form
        className="flex min-w-0 items-start gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setEditing(false);
        }}
      >
        {avatar}
        {/* Deux rangées : les champs, puis les boutons. Sur une seule, la
            colonne n'a pas la place dès qu'une ligne porte trois actions. */}
        <span className="flex min-w-0 max-w-[420px] flex-1 flex-col gap-2 whitespace-normal">
          <span className="flex min-w-0 gap-2">
            <Input
              autoFocus
              aria-label={`Prénom de ${email}`}
              placeholder="Prénom"
              autoComplete="off"
              maxLength={40}
              required
              value={first}
              onChange={(e) => setFirst(e.target.value)}
              className="h-8 min-w-0 flex-1"
            />
            <Input
              aria-label={`Nom de ${email}`}
              placeholder="Nom"
              autoComplete="off"
              maxLength={40}
              required
              value={last}
              onChange={(e) => setLast(e.target.value)}
              className="h-8 min-w-0 flex-1"
            />
          </span>
          <span className="flex items-center gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Enregistrement…" : "Enregistrer"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => setEditing(false)}
            >
              Annuler
            </Button>
          </span>
        </span>
      </form>
    );
  }

  return (
    <span className="group/name flex min-w-0 items-center gap-3">
      {avatar}
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium text-foreground">
            {shownName}
            {isSelf && <span className="font-normal text-muted-foreground"> · vous</span>}
          </span>
          {complete ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Modifier le prénom et le nom de ${email}`}
                  className="shrink-0 text-muted-foreground opacity-0 transition-opacity focus-visible:opacity-100 group-hover/name:opacity-100"
                  onClick={open}
                >
                  <Pencil />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Modifier le prénom et le nom</TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={open}
              title="Saisir le prénom et le nom de ce membre"
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
            >
              Compléter le nom
            </button>
          )}
        </span>
        <span className="truncate text-xs text-muted-foreground">{email}</span>
      </span>
    </span>
  );
}
