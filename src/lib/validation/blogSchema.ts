import * as z from "zod";

export const blogSchema = z.object({
  title: z.string().min(2, "Title is required"),
  image: z.string().url("Image URL is required"),
  description: z.string().min(1, "Description required"),
});
export type BlogFormValues = z.infer<typeof blogSchema>;
