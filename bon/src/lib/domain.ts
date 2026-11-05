import { z } from "zod";
import { catalogueSchema } from "./business-page";

export const industries = [
  "Healthcare",
  "Hotels",
  "Furniture & interiors",
  "Construction materials",
  "Manufacturing",
  "Trading",
  "Supermarkets",
  "Restaurants",
  "Automobile dealerships",
  "Education",
  "Logistics",
  "Professional services",
] as const;
export const roles = [
  "owner",
  "admin",
  "manager",
  "accountant",
  "staff",
  "viewer",
] as const;
export type Role = (typeof roles)[number];
export const permissions: Record<Role, readonly string[]> = {
  owner: ["read", "crm", "inventory", "sales", "finance", "staff"],
  admin: ["read", "crm", "inventory", "sales", "finance", "staff"],
  manager: ["read", "crm", "inventory", "sales"],
  accountant: ["read", "finance"],
  staff: ["read", "crm", "sales"],
  viewer: ["read"],
};
export const can = (role: Role, permission: string) =>
  permissions[role]?.includes(permission) ?? false;
const name = z.string().trim().min(2).max(120);
const optionalText = z.string().trim().max(300).default("");
export const businessSchema = z.object({
  name,
  industry: z.enum(industries),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/)
    .default(""),
});
export const contactSchema = z.object({
  name,
  kind: z.enum(["customer", "supplier", "both"]),
  email: z.union([z.literal(""), z.email()]).default(""),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{0,25}$/)
    .default(""),
  notes: optionalText,
});
export const productSchema = z.object({
  name,
  sku: z.string().trim().min(1).max(60),
  unit: z.string().trim().min(1).max(20),
  price_paise: z.number().int().min(0).max(1000000000),
});
export const warehouseSchema = z.object({ name, address: optionalText });
export const departmentSchema = z.object({ name });
export const orderSchema = z.object({
  contact_id: z.uuid(),
  kind: z.enum(["quotation", "sale", "purchase"]),
  reference: z.string().trim().min(1).max(80),
  total_paise: z.number().int().min(0).max(1000000000),
  notes: optionalText,
});
export const expenseSchema = z.object({
  description: name,
  amount_paise: z.number().int().min(1).max(1000000000),
  incurred_on: z.iso.date(),
  category: z.string().trim().min(1).max(60),
});
export const movementSchema = z.object({
  product_id: z.uuid(),
  warehouse_id: z.uuid(),
  quantity: z
    .number()
    .finite()
    .refine((n) => n !== 0 && Math.abs(n) <= 1000000),
  reason: z.string().trim().min(3).max(300),
  request_id: z.uuid(),
});
export const memberSchema = z.object({
  user_id: z.uuid(),
  role: z.enum(roles).exclude(["owner"]),
  department_id: z.union([z.uuid(), z.null()]).default(null),
});
export const resources = {
  catalogue: {
    title: "Product & service catalogue",
    table: "bon_catalogue",
    schema: catalogueSchema,
    permission: "staff",
    columns: ["name", "kind", "description", "price_paise"],
  },
  contacts: {
    title: "Customers & suppliers",
    table: "bon_contacts",
    schema: contactSchema,
    permission: "crm",
    columns: ["name", "kind", "email", "phone", "notes"],
  },
  products: {
    title: "Products",
    table: "bon_products",
    schema: productSchema,
    permission: "inventory",
    columns: ["name", "sku", "unit", "price_paise"],
  },
  warehouses: {
    title: "Warehouses",
    table: "bon_warehouses",
    schema: warehouseSchema,
    permission: "inventory",
    columns: ["name", "address"],
  },
  departments: {
    title: "Departments",
    table: "bon_departments",
    schema: departmentSchema,
    permission: "staff",
    columns: ["name"],
  },
  orders: {
    title: "Quotations & orders",
    table: "bon_orders",
    schema: orderSchema,
    permission: "sales",
    columns: [
      "reference",
      "kind",
      "contact_id",
      "total_paise",
      "status",
      "notes",
    ],
  },
  expenses: {
    title: "Expenses",
    table: "bon_expenses",
    schema: expenseSchema,
    permission: "finance",
    columns: ["description", "category", "amount_paise", "incurred_on"],
  },
} as const;
export type Resource = keyof typeof resources;
export const isResource = (value: string): value is Resource =>
  Object.hasOwn(resources, value);
export const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    paise / 100,
  );
export const industryExtensions: Record<(typeof industries)[number], string[]> =
  {
    Healthcare: ["Batch & expiry", "Prescription workflows"],
    Hotels: ["Rooms & reservations", "Housekeeping"],
    "Furniture & interiors": ["Project estimates", "Installation scheduling"],
    "Construction materials": ["Bulk units", "Site deliveries"],
    Manufacturing: ["Bills of materials", "Production jobs"],
    Trading: ["Supplier quotations", "Trade links"],
    Supermarkets: ["Barcode checkout", "Promotions"],
    Restaurants: ["Menu & tables", "Kitchen tickets"],
    "Automobile dealerships": ["Vehicle VIN", "Service jobs"],
    Education: ["Admissions", "Fee schedules"],
    Logistics: ["Consignments", "Delivery proof"],
    "Professional services": ["Engagements", "Time billing"],
  };
