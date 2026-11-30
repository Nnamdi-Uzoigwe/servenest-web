"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { api, ApiError } from "@/lib/api";
import { ICON_KEYS } from "@/lib/catalog-constants";
import { nairaToKobo } from "@/lib/money";
import { getSession } from "@/lib/session";

export interface FormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export interface ToggleResult {
  error?: string;
}

export type SignResult =
  | { error: string }
  | {
      uploadUrl: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      publicId: string;
      allowedFormats: string;
    };

const ID = /^[a-f0-9]{24}$/i;

// The forms hide controls from dispatchers, but this is the check that counts
async function adminProblem(): Promise<string | null> {
  const session = await getSession();
  if (!session.ok) return "Your session has ended. Please sign in again.";
  if (session.user.role !== "admin") return "Only administrators can change the catalogue.";
  return null;
}

function collect(issues: { path: ReadonlyArray<PropertyKey>; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

// The API names two fields differently from the form
const API_FIELDS: Record<string, string> = {
  startingPrice: "price",
  estimatedDurationMinutes: "duration",
};

function apiFailure(err: unknown, nameField?: string): FormState {
  if (!(err instanceof ApiError)) return { error: "Something went wrong. Please try again." };

  if (err.status === 409 && nameField) {
    return { fieldErrors: { [nameField]: "That name is already used. Choose a different one." } };
  }

  if (err.status === 400 && err.details) {
    const fieldErrors: Record<string, string> = {};
    for (const [key, value] of Object.entries(err.details)) {
      fieldErrors[API_FIELDS[key] ?? key] = Array.isArray(value) ? String(value[0]) : String(value);
    }
    return { error: err.message, fieldErrors };
  }

  return { error: err.message };
}

type ImageChange =
  | { kind: "keep" }
  | { kind: "remove" }
  | { kind: "set"; value: { url: string; publicId: string } };

// Returns null when the form says "set" but the upload details are missing
function readImage(formData: FormData): ImageChange | null {
  const action = String(formData.get("imageAction") ?? "keep");
  if (action === "remove") return { kind: "remove" };
  if (action !== "set") return { kind: "keep" };

  const url = String(formData.get("imageUrl") ?? "");
  const publicId = String(formData.get("imagePublicId") ?? "");
  return url && publicId ? { kind: "set", value: { url, publicId } } : null;
}

function imageField(change: ImageChange, isUpdate: boolean) {
  if (change.kind === "set") return { image: change.value };
  // null removes the stored image. A new item has nothing to remove.
  if (change.kind === "remove" && isUpdate) return { image: null };
  return {};
}

// Uploads

export async function signImageUploadAction(): Promise<SignResult> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  try {
    return await api<Exclude<SignResult, { error: string }>>("/uploads/sign", {
      method: "POST",
      body: { purpose: "service_image" },
    });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not prepare the upload." };
  }
}

// Categories

const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(60, "Keep the name under 60 characters"),
  description: z.string().trim().max(300, "Keep the description under 300 characters"),
  iconKey: z.enum(ICON_KEYS),
  sortOrder: z.coerce
    .number()
    .int("Use a whole number")
    .min(0, "Use 0 or more")
    .max(1000, "Use 1000 or less"),
});

export async function saveCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  const id = String(formData.get("id") ?? "");
  if (id && !ID.test(id)) return { error: "That category is not valid." };

  const parsed = categorySchema.safeParse({
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? "",
    iconKey: formData.get("iconKey"),
    sortOrder: formData.get("sortOrder") ?? "0",
  });
  if (!parsed.success) return { fieldErrors: collect(parsed.error.issues) };

  const image = readImage(formData);
  if (!image) return { error: "The image did not finish uploading. Upload it again." };

  const body = {
    ...parsed.data,
    isActive: formData.get("isActive") === "on",
    ...imageField(image, !!id),
  };

  try {
    if (id) await api(`/admin/catalog/categories/${id}`, { method: "PATCH", body });
    else await api("/admin/catalog/categories", { method: "POST", body });
  } catch (err) {
    return apiFailure(err, "name");
  }

  revalidatePath("/admin/services", "layout");
  redirect("/admin/services/categories");
}

export async function setCategoryActiveAction(id: string, value: boolean): Promise<ToggleResult> {
  const problem = await adminProblem();
  if (problem) return { error: problem };
  if (!ID.test(id)) return { error: "That request was not valid." };

  try {
    await api(`/admin/catalog/categories/${id}`, { method: "PATCH", body: { isActive: value } });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not save. Try again." };
  }

  revalidatePath("/admin/services", "layout");
  return {};
}

export async function deleteCategoryAction(id: string): Promise<ToggleResult> {
  const problem = await adminProblem();
  if (problem) return { error: problem };
  if (!ID.test(id)) return { error: "That request was not valid." };

  try {
    await api(`/admin/catalog/categories/${id}`, { method: "DELETE" });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not delete. Try again." };
  }

  revalidatePath("/admin/services", "layout");
  return {};
}

// Services

const serviceSchema = z.object({
  category: z.string().regex(ID, "Choose a category"),
  name: z.string().trim().min(2, "Enter a name").max(80, "Keep the name under 80 characters"),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters"),
  pricingNote: z.string().trim().max(200, "Keep the note under 200 characters"),
  duration: z.coerce
    .number()
    .int("Use whole minutes")
    .min(15, "At least 15 minutes")
    .max(1440, "At most 24 hours (1440 minutes)"),
});

export async function saveServiceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const problem = await adminProblem();
  if (problem) return { error: problem };

  const id = String(formData.get("id") ?? "");
  if (id && !ID.test(id)) return { error: "That service is not valid." };

  const parsed = serviceSchema.safeParse({
    category: formData.get("category") ?? "",
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? "",
    pricingNote: formData.get("pricingNote") ?? "",
    duration: formData.get("duration") ?? "",
  });

  const fieldErrors = parsed.success ? {} : collect(parsed.error.issues);

  const kobo = nairaToKobo(String(formData.get("price") ?? ""));
  if (kobo === null) {
    fieldErrors.price = "Enter an amount in naira, for example 8500 or 8500.50";
  }

  if (!parsed.success || kobo === null) return { fieldErrors };

  const image = readImage(formData);
  if (!image) return { error: "The image did not finish uploading. Upload it again." };

  const { duration, ...rest } = parsed.data;
  const body = {
    ...rest,
    startingPrice: kobo,
    estimatedDurationMinutes: duration,
    isActive: formData.get("isActive") === "on",
    isAvailable: formData.get("isAvailable") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    ...imageField(image, !!id),
  };

  try {
    if (id) await api(`/admin/catalog/services/${id}`, { method: "PATCH", body });
    else await api("/admin/catalog/services", { method: "POST", body });
  } catch (err) {
    return apiFailure(err, "name");
  }

  revalidatePath("/admin/services", "layout");
  redirect("/admin/services");
}

const FLAGS = ["isActive", "isAvailable", "isFeatured"] as const;

export async function setServiceFlagAction(
  id: string,
  field: (typeof FLAGS)[number],
  value: boolean
): Promise<ToggleResult> {
  const problem = await adminProblem();
  if (problem) return { error: problem };
  if (!ID.test(id) || !FLAGS.includes(field)) return { error: "That request was not valid." };

  try {
    await api(`/admin/catalog/services/${id}`, { method: "PATCH", body: { [field]: value } });
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not save. Try again." };
  }

  revalidatePath("/admin/services", "layout");
  return {};
}