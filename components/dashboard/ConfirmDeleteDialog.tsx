import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "#root/components/ui/alert-dialog";

interface ConfirmDeleteDialogProps {
  /** What is about to be deleted, e.g. the product name. Null keeps it closed. */
  target: { label: string } | null;
  /** What is being deleted, e.g. "product". */
  noun: string;
  /** Extra warning shown under the question. */
  warning?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/** One "Are you sure?" step for every immediate delete in the dashboard. */
export function ConfirmDeleteDialog({
  target,
  noun,
  warning,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this {noun}?</AlertDialogTitle>
          <AlertDialogDescription>
            {target ? `"${target.label}" will be deleted.` : ""}{" "}
            {warning ?? "This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
            onClick={onConfirm}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
