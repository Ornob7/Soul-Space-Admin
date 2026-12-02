import * as z from "zod";

export const subscriptionSchema = z.object({
  title: z.string().min(2, "Title is required"),
  fee: z.number().min(0, "Fee must be positive"),
  planType: z.enum(["monthly", "yearly"]),
  description: z.string().min(1, "Description required"),
});

export type SubscriptionFormValues = z.infer<typeof subscriptionSchema>;
