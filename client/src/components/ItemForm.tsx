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

const itemSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  price: z.string().min(1, "Price is required"),
  image_url: z.string().optional(),
});

type ItemFormData = z.infer<typeof itemSchema>;

interface ItemFormProps {
  wishlistId: string;
  onSuccess: () => void;
  onCancel: () => void;
  initialData?: Partial<ItemFormData>;
  itemId?: string;
}

export function ItemForm({ wishlistId, onSuccess, onCancel, initialData, itemId }: ItemFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageUrl, setImageUrl] = useState(initialData?.image_url || "");
  const { toast } = useToast();

  const form = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      price: initialData?.price || "",
      image_url: initialData?.image_url || "",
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
      setImageUrl(imageUrl);
      form.setValue("image_url", imageUrl);
      toast({
        title: "Image uploaded successfully",
        description: "Your item image has been uploaded.",
      });
    }
  };

  const onSubmit = async (data: ItemFormData) => {
    setIsSubmitting(true);
    try {
      const method = itemId ? "PUT" : "POST";
      const url = itemId ? `/api/wishlist-items/${itemId}` : `/api/wishlists/${wishlistId}/items`;
      
      await apiRequest(method, url, { ...data, image_url: imageUrl });
      
      toast({
        title: "Success",
        description: `Item ${itemId ? "updated" : "added"} successfully!`,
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
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>
          {itemId ? "Edit Experience" : "Add New Experience"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="title">Experience Title</Label>
            <Input
              id="title"
              placeholder="Couples Spa Day"
              {...form.register("title")}
              data-testid="input-item-title"
            />
            {form.formState.errors.title && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Relaxing spa treatments for two..."
              rows={3}
              {...form.register("description")}
              data-testid="input-item-description"
            />
          </div>

          <div>
            <Label htmlFor="price">Price ($)</Label>
            <Input
              id="price"
              type="number"
              placeholder="350"
              step="0.01"
              {...form.register("price")}
              data-testid="input-item-price"
            />
            {form.formState.errors.price && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.price.message}
              </p>
            )}
          </div>

          <div>
            <Label>Item Image</Label>
            {imageUrl && (
              <div className="mb-2">
                <img
                  src={imageUrl}
                  alt="Item preview"
                  className="w-full h-32 object-cover rounded-lg"
                />
              </div>
            )}
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={10485760}
              onGetUploadParameters={handleImageUpload}
              onComplete={handleImageComplete}
              data-testid="button-upload-item-image"
            >
              <div className="flex items-center gap-2">
                <i className="fas fa-image"></i>
                <span>{imageUrl ? "Change Image" : "Upload Image"}</span>
              </div>
            </ObjectUploader>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
              data-testid="button-cancel-item"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1"
              data-testid="button-submit-item"
            >
              {isSubmitting ? "Saving..." : itemId ? "Update" : "Add Item"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
