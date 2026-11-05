import { z } from "zod";
export const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).default(""),
  location: z.string().trim().max(300).default(""),
  phone: z.string().trim().regex(/^[+0-9 ()-]{0,25}$/).default(""),
  opening_hours: z.string().trim().max(200).default(""),
});
export type BusinessProfile = z.infer<typeof profileSchema>;
export const catalogueSchema = z.object({
  name: z.string().trim().min(2).max(120),
  kind: z.enum(["product", "service"]),
  description: z.string().trim().max(300).default(""),
  price_paise: z.number().int().min(0).max(1000000000),
});
