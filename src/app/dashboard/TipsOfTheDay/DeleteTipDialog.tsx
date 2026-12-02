import { API_BASE_URL } from "@/lib/config";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { TipOfTheDay } from "./page";

interface DeleteTipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  tip: TipOfTheDay;
  authToken: string | null;
}

const BASE_URL = API_BASE_URL;

export default function DeleteTipDialog({
  open,
  onOpenChange,
  onSuccess,
  tip,
  authToken,
}: DeleteTipDialogProps) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    // Check authentication
    if (!authToken) {
      toast.error("Authentication token not found. Please login again.");
      return;
    }

    try {
      setDeleting(true);
      
      const response = await fetch(`${BASE_URL}/tips-of-the-day/${tip.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`,
        },
      });

      if (response.status === 401) {
        toast.error("Session expired. Please login again.");
        onOpenChange(false);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete tip");
      }

      const data = await response.json();
      
      if (data.success) {
        onSuccess();
      } else {
        throw new Error(data.message || "Failed to delete tip");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to delete tip");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the tip{" "}
            <span className="font-semibold">{tip?.title}</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}