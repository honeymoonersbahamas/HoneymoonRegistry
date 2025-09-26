import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { UploadResult } from "@uppy/core";

const wishlistSchema = z.object({
  title: z.string().min(1, "Title is required"),
  story: z.string().optional().or(z.literal("")),
  goal_amount: z.string().min(1, "Goal amount is required").refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: "Goal amount must be a valid positive number"
  }),
  hero_image_url: z.string().optional().or(z.literal("")),
});

type WishlistFormData = z.infer<typeof wishlistSchema>;

interface WishlistFormProps {
  onSuccess: () => void;
  initialData?: Partial<WishlistFormData>;
  wishlistId?: string;
}

export function WishlistForm({ onSuccess, initialData, wishlistId }: WishlistFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [heroImageUrl, setHeroImageUrl] = useState(initialData?.hero_image_url || "");
  const { toast } = useToast();

  const form = useForm<WishlistFormData>({
    resolver: zodResolver(wishlistSchema),
    defaultValues: {
      title: initialData?.title || "",
      story: initialData?.story || "",
      goal_amount: initialData?.goal_amount || "",
      hero_image_url: initialData?.hero_image_url || "",
    },
  });

  const handleImageUpload = async () => {
    const response = await fetch("/api/objects/upload", { method: "POST" });
    const { uploadURL } = await response.json();
    return { method: "PUT" as const, url: uploadURL };
  };

  const handleImageComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const imageUrl = uploadedFile.uploadURL;
      setHeroImageUrl(imageUrl);
      form.setValue("hero_image_url", imageUrl);
      toast({
        title: "Image uploaded successfully",
        description: "Your hero image has been uploaded.",
      });
    }
  };

  const onSubmit = async (data: WishlistFormData) => {
    setIsSubmitting(true);
    try {
      const method = wishlistId ? "PUT" : "POST";
      const url = wishlistId ? `/api/wishlists/${wishlistId}` : "/api/wishlists";
      
      await apiRequest(method, url, { ...data, hero_image_url: heroImageUrl });
      
      toast({
        title: "Success",
        description: `Wishlist ${wishlistId ? "updated" : "created"} successfully!`,
      });
      
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl font-serif">
          {wishlistId ? "Edit Your Honeymoon Fund" : "Create Your Honeymoon Fund"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title">Fund Title</Label>
            <Input
              id="title"
              placeholder="John & Jane's Bali Adventure"
              {...form.register("title")}
              data-testid="input-title"
            />
            {form.formState.errors.title && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="story">Your Story</Label>
            <Textarea
              id="story"
              placeholder="Tell your friends and family about your dream honeymoon..."
              rows={4}
              {...form.register("story")}
              data-testid="input-story"
            />
          </div>

          <div>
            <Label htmlFor="goal_amount">Goal Amount ($)</Label>
            <Input
              id="goal_amount"
              type="number"
              placeholder="8500"
              step="0.01"
              {...form.register("goal_amount")}
              data-testid="input-goal-amount"
            />
            {form.formState.errors.goal_amount && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.goal_amount.message}
              </p>
            )}
          </div>

          <div>
            <Label>Hero Image</Label>
            {heroImageUrl && (
              <div className="mb-4">
                <img
                  src={heroImageUrl}
                  alt="Hero preview"
                  className="w-full h-48 object-cover rounded-lg"
                />
              </div>
            )}
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={10485760}
              onGetUploadParameters={handleImageUpload}
              onComplete={handleImageComplete}
              data-testid="button-upload-hero"
            >
              <div className="flex items-center gap-2">
                <i className="fas fa-image"></i>
                <span>{heroImageUrl ? "Change Hero Image" : "Upload Hero Image"}</span>
              </div>
            </ObjectUploader>
          </div>

          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1"
              data-testid="button-submit-wishlist"
            >
              {isSubmitting ? "Saving..." : wishlistId ? "Update Fund" : "Create Fund"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
