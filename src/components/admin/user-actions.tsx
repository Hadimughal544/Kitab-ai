"use client";

import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRunAction } from "@/hooks/use-run-action";
import { banUser, deleteUser, setUserRole, unbanUser } from "@/lib/admin/actions";
import type { AdminUserRow } from "@/lib/admin/queries";

type Props = { user: AdminUserRow; isSelf: boolean };

export function UserActions({ user, isSelf }: Props) {
  const [dialog, setDialog] = useState<"ban" | "delete" | null>(null);
  const [reason, setReason] = useState("");
  const [pending, run] = useRunAction();
  const isAdmin = user.role === "admin";
  const close = () => setDialog(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.name}`} disabled={pending}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {isSelf ? (
            <DropdownMenuItem disabled>You can&apos;t change your own account</DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => run(() => setUserRole({ userId: user.id, role: isAdmin ? "user" : "admin" }), isAdmin ? "Admin role removed." : "Made an admin.")}>
                {isAdmin ? "Remove admin role" : "Make admin"}
              </DropdownMenuItem>
              {user.banned ? (
                <DropdownMenuItem onSelect={() => run(() => unbanUser({ userId: user.id }), "User unbanned.")}>Unban</DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setDialog("ban")}>Ban…</DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                Delete…
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === "ban"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ban {user.name}?</DialogTitle>
            <DialogDescription>They will be signed out everywhere and won&apos;t be able to sign in until unbanned.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="ban-reason">Reason (optional, visible to admins)</Label>
            <Textarea id="ban-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} rows={3} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={pending} onClick={() => run(() => banUser({ userId: user.id, reason }), "User banned.", () => { setReason(""); close(); })}>
              Ban user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "delete"} onOpenChange={(open) => !open && close()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {user.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the account ({user.email}) with its history and saved answers. It can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={() => run(() => deleteUser({ userId: user.id }), "User deleted.", close)}>
              Delete user
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
