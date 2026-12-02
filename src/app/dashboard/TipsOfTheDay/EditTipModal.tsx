import { API_BASE_URL } from "@/lib/config";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { TipOfTheDay, UserMood } from "./page";

interface EditTipModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  tip: TipOfTheDay;
  userMoods: UserMood[];
  loading: boolean;
  authToken: string | null;
}

const BASE_URL = API_BASE_URL;

export default function EditTipModal({
  open,
  onOpenChange,
  onSuccess,
  tip,
  userMoods,
  loading,
  authToken,
}: EditTipModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    for_all: true,
    user_moods: [] as string[],
  });
  const [submitting, setSubmitting] = useState(false);
  const [fetching, setFetching] = useState(false);

  // Fetch tip details when modal opens
  useEffect(() => {
    if (open && tip && authToken) {
      fetchTipDetails();
    }
  }, [open, tip, authToken]);

  const fetchTipDetails = async () => {
    if (!authToken) {
      toast.error("Authentication token not found");
      return;
    }

    try {
      setFetching(true);
      const response = await fetch(`${BASE_URL}/tips-of-the-day/${tip.id}`, {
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
        throw new Error("Failed to fetch tip details");
      }

      const data = await response.json();
      
      if (data.success && data.data) {
        const tipData = data.data;
        setFormData({
          title: tipData.title || "",
          description: tipData.description || "",
          for_all: tipData.for_all || true,
          user_moods: tipData.user_moods?.map((mood: UserMood) => mood.id) || [],
        });
      }
    } catch (error) {
      toast.error("Failed to load tip details");
      console.error(error);
    } finally {
      setFetching(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSwitchChange = (name: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      [name]: checked,
      // If for_all is enabled, clear selected moods
      ...(name === "for_all" && checked ? { user_moods: [] } : {}),
    }));
  };

  const toggleMoodSelection = (moodId: string) => {
    setFormData((prev) => {
      const isSelected = prev.user_moods.includes(moodId);
      if (isSelected) {
        return {
          ...prev,
          user_moods: prev.user_moods.filter((id) => id !== moodId),
        };
      } else {
        return {
          ...prev,
          user_moods: [...prev.user_moods, moodId],
        };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.title.trim()) {
      toast.error("Title is required");
      return;
    }
    
    if (!formData.description.trim()) {
      toast.error("Description is required");
      return;
    }
    
    if (!formData.for_all && formData.user_moods.length === 0) {
      toast.error("Please select at least one user mood or enable 'For All'");
      return;
    }

    // Check authentication
    if (!authToken) {
      toast.error("Authentication token not found. Please login again.");
      return;
    }

    try {
      setSubmitting(true);
      
      // Note: Removed is_active from the payload
      const payload = {
        title: formData.title,
        description: formData.description,
        for_all: formData.for_all,
        user_moods: formData.user_moods,
      };
      
      const response = await fetch(`${BASE_URL}/tips-of-the-day/${tip.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        toast.error("Session expired. Please login again.");
        onOpenChange(false);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update tip");
      }

      const data = await response.json();
      
      if (data.success) {
        onSuccess();
      } else {
        throw new Error(data.message || "Failed to update tip");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update tip");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Tip</DialogTitle>
        </DialogHeader>
        
        {fetching ? (
          <div className="py-8 text-center">Loading tip details...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Enter tip title"
                required
              />
            </div>
            
            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Enter tip description"
                rows={4}
                required
              />
            </div>
            
            {/* For All Switch */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="for_all">For All Users</Label>
                <p className="text-sm text-muted-foreground">
                  This tip will be shown to all users regardless of their mood
                </p>
              </div>
              <Switch
                id="for_all"
                checked={formData.for_all}
                onCheckedChange={(checked) => handleSwitchChange("for_all", checked)}
              />
            </div>
            
            {/* User Moods Selection */}
            {!formData.for_all && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Select User Moods</Label>
                  <p className="text-sm text-muted-foreground">
                    Select one or more user moods for this tip
                  </p>
                </div>
                
                {loading ? (
                  <div className="text-sm text-muted-foreground">Loading moods...</div>
                ) : userMoods.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No user moods available</div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {userMoods.map((mood) => (
                      <div
                        key={mood.id}
                        className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                          formData.user_moods.includes(mood.id)
                            ? "border-primary bg-primary/5"
                            : "border-muted"
                        }`}
                        onClick={() => toggleMoodSelection(mood.id)}
                      >
                        <span className="text-sm">{mood.title}</span>
                        {formData.user_moods.includes(mood.id) ? (
                          <Check className="h-4 w-4 text-primary" />
                        ) : (
                          <div className="h-4 w-4 border rounded" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Selected Moods Preview */}
                {formData.user_moods.length > 0 && (
                  <div className="space-y-2">
                    <Label>Selected Moods</Label>
                    <div className="flex flex-wrap gap-2">
                      {formData.user_moods.map((moodId) => {
                        const mood = userMoods.find((m) => m.id === moodId);
                        return mood ? (
                          <Badge
                            key={moodId}
                            variant="secondary"
                            className="flex items-center gap-1"
                          >
                            {mood.title}
                            <button
                              type="button"
                              onClick={() => toggleMoodSelection(moodId)}
                              className="ml-1 hover:text-destructive"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Updating..." : "Update Tip"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}