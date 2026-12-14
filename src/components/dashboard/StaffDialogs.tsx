"use client";

import { EllipsisIcon, MailIcon, PencilIcon, UserMinusIcon, UserPlusIcon } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { inviteStaff, resendLink, updateStaff } from "@/app/backstage/(app)/admin/people/actions";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { ROLE_LABELS, STAFF_ROLES } from "@/lib/roles";
import { TRACK_TITLES } from "@/lib/tracks";

interface Access {
  roles: string[];
  tracks: string[];
  githubLogin: string;
}

function toggle(list: string[], item: string, on: boolean): string[] {
  return on ? [...list, item] : list.filter((entry) => entry !== item);
}

function AccessFields({ access, onChange }: { access: Access; onChange: (next: Access) => void }) {
  return (
    <>
      <FieldSet>
        <FieldLegend variant="label">Roles</FieldLegend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {STAFF_ROLES.map((role) => (
            <Label key={role} className="font-normal">
              <Checkbox checked={access.roles.includes(role)} onCheckedChange={(on) => onChange({ ...access, roles: toggle(access.roles, role, on) })} />
              {ROLE_LABELS[role]}
            </Label>
          ))}
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend variant="label">Tracks</FieldLegend>
        <FieldDescription>None ticked: all tracks.</FieldDescription>
        <div className="flex flex-col gap-2">
          {TRACK_TITLES.map((track) => (
            <Label key={track} className="font-normal">
              <Checkbox checked={access.tracks.includes(track)} onCheckedChange={(on) => onChange({ ...access, tracks: toggle(access.tracks, track, on) })} />
              {track}
            </Label>
          ))}
        </div>
      </FieldSet>
      <Field>
        <FieldLabel htmlFor="staff-github">GitHub username</FieldLabel>
        <Input
          id="staff-github"
          autoComplete="off"
          placeholder="Optional"
          value={access.githubLogin}
          onChange={(event) => onChange({ ...access, githubLogin: event.target.value })}
          className="font-mono"
        />
      </Field>
    </>
  );
}

const EMPTY_ACCESS: Access = { roles: ["judge"], tracks: [], githubLogin: "" };

export function InviteStaffDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [access, setAccess] = useState<Access>(EMPTY_ACCESS);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reset = () => {
    setEmail("");
    setName("");
    setAccess(EMPTY_ACCESS);
    setError(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await inviteStaff({ email, name, ...access });
      if (!result.ok) return setError(result.error);
      setNotice(result.message ?? null);
      reset();
      setOpen(false);
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setNotice(null);
        }}
      >
        <DialogTrigger render={<Button size="sm" />}>
          <UserPlusIcon data-icon="inline-start" />
          Invite
        </DialogTrigger>
        <DialogContent className="dark font-sans sm:max-w-lg">
          <form onSubmit={submit} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>Invite staff</DialogTitle>
              <DialogDescription>Creates the account and emails a sign-in link.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="invite-email">Email</FieldLabel>
                <Input id="invite-email" type="email" required autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="invite-name">Name</FieldLabel>
                <Input id="invite-name" required maxLength={80} autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
              </Field>
            </div>
            <AccessFields access={access} onChange={setAccess} />
            <FieldError>{error}</FieldError>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Send invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

interface PersonMenuProps {
  userId: string;
  name: string;
  roles: string[];
  tracks: string[];
  githubLogin: string | null;
  /** Staff can get a sign-in link; a participant account first needs a role. */
  staff: boolean;
}

/** The row menu on Access: send a sign-in link, edit access, remove access. */
export function PersonMenu({ userId, name, roles, tracks, githubLogin, staff }: PersonMenuProps) {
  const initial = (): Access => ({ roles, tracks, githubLogin: githubLogin ?? "" });
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [access, setAccess] = useState<Access>(initial);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateStaff(userId, access.roles, access.tracks, access.githubLogin);
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  };

  const remove = () =>
    startTransition(async () => {
      const result = await updateStaff(userId, [], tracks, githubLogin ?? "");
      if (result.ok) setRemoving(false);
      else setError(result.error);
    });

  const send = () =>
    startTransition(async () => {
      setStatus("Sending…");
      const result = await resendLink(userId);
      setStatus(result.ok ? "Link sent" : result.error);
    });

  return (
    <span className="inline-flex items-center justify-end gap-2">
      {status ? (
        <span role="status" className="text-xs text-muted-foreground">
          {status}
        </span>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`} />}>
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="dark min-w-48 font-sans">
          {staff ? (
            <DropdownMenuItem onClick={send} disabled={pending}>
              <MailIcon />
              Send sign-in link
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onClick={() => {
              setAccess(initial());
              setError(null);
              setOpen(true);
            }}
          >
            <PencilIcon />
            Edit access
          </DropdownMenuItem>
          {staff ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => {
                  setError(null);
                  setRemoving(true);
                }}
              >
                <UserMinusIcon />
                Remove access
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent className="dark font-sans">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {name} from Backstage?</AlertDialogTitle>
            <AlertDialogDescription>
              Takes away every staff role: they lose Backstage access on their next click and get no more sign-in links. Scores they gave stay. You can invite them again any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error ? <FieldError>{error}</FieldError> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Remove access
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="dark font-sans sm:max-w-lg">
          <form onSubmit={submit} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>{name}</DialogTitle>
              <DialogDescription>Removing all staff roles revokes Backstage access.</DialogDescription>
            </DialogHeader>
            <AccessFields access={access} onChange={setAccess} />
            <FieldError>{error}</FieldError>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </span>
  );
}
