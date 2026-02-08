import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Layout from "@/components/layout";
import { useStore } from "@/lib/store";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  price: z.coerce.number().min(0.01, "Price must be greater than 0"),
  quantity: z.coerce.number().int().min(0, "Quantity cannot be negative"),
  color: z.string().optional(),
  company: z.string().optional(),
  warranty: z.string().optional(),
  discount: z.coerce.number().min(0).max(100).optional(),
  imageUrl: z.string().url("Must be a valid URL").or(z.literal("")).optional(),
});

export default function AddItem() {
  const { addItem, updateItem, items } = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isDragging, setIsDragging] = useState(false);

  const searchParams = new URLSearchParams(
    typeof window !== "undefined" ? window.location.search : "",
  );
  const editId = searchParams.get("edit");
  const editingItem = editId ? items.find((i) => i.id === editId) : undefined;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: editingItem?.name ?? "",
      price: editingItem?.price ?? 0,
      quantity: editingItem?.quantity ?? 0,
      color: editingItem?.color ?? "",
      company: editingItem?.company ?? "",
      warranty: editingItem?.warranty ?? "",
      discount: editingItem?.discount ?? 0,
      imageUrl: editingItem?.imageUrl ?? "",
    },
  });

  const imagePreview = form.watch("imageUrl");

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please drop an image file (PNG, JPG, WEBP).",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      form.setValue("imageUrl", String(reader.result), { shouldDirty: true });
    };
    reader.readAsDataURL(file);
  };

  const dropzoneClasses = useMemo(
    () =>
      [
        "border border-dashed rounded-md p-4 text-sm transition-colors",
        "flex items-center justify-center text-center",
        isDragging
          ? "border-primary bg-primary/5"
          : "border-input bg-muted/30",
      ].join(" "),
    [isDragging],
  );

  useEffect(() => {
    if (editingItem) {
      form.reset({
        name: editingItem.name,
        price: editingItem.price,
        quantity: editingItem.quantity,
        color: editingItem.color ?? "",
        company: editingItem.company ?? "",
        warranty: editingItem.warranty ?? "",
        discount: editingItem.discount ?? 0,
        imageUrl: editingItem.imageUrl ?? "",
      });
    } else {
      form.reset({
        name: "",
        price: 0,
        quantity: 0,
        color: "",
        company: "",
        warranty: "",
        discount: 0,
        imageUrl: "",
      });
    }
  }, [editingItem, form]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    if (editingItem) {
      updateItem(editingItem.id, values);
    } else {
      addItem(values);
    }
    toast({
      title: editingItem ? "Item Updated" : "Item Added",
      description: editingItem
        ? `${values.name} has been updated.`
        : `${values.name} has been added to inventory.`,
    });
    setLocation("/");
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">
            {editingItem ? "Edit Item" : "Add New Item"}
          </h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Item Details</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Item Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. iPhone 15 Pro" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                      <FormLabel>Price (INR) *</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity *</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="company"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company / Brand</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Apple" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Color</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Titanium" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="warranty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Warranty</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 12 months" {...field} />
                      </FormControl>
                      <FormDescription>
                        Optional warranty period or coverage notes.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="discount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount (%)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" max="100" {...field} />
                      </FormControl>
                      <FormDescription>
                        Optional discount to apply to this item initially.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Image URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/image.jpg" {...field} />
                      </FormControl>
                      <FormDescription>
                        Link to a product image, or drag & drop a file below.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div
                  className={dropzoneClasses}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleImageFile(file);
                  }}
                >
                  <div className="space-y-2">
                    <div className="font-medium">Drag & drop an image here</div>
                    <div className="text-muted-foreground">
                      or click to choose a file
                    </div>
                    <Input
                      type="file"
                      accept="image/*"
                      className="cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFile(file);
                      }}
                    />
                  </div>
                </div>

                {imagePreview && (
                  <div className="border rounded-md overflow-hidden">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full max-h-[220px] object-cover"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-4 pt-4">
                  <Link href="/">
                    <Button variant="outline" type="button">Cancel</Button>
                  </Link>
                  <Button type="submit">
                    {editingItem ? "Save Changes" : "Save Item"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
