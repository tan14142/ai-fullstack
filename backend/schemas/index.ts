import { z } from "zod"

export const RegisterSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().trim().min(1, "Name is required"),
})

export const LoginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password required"),
})

export const CreateCampaignSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subject: z.string().min(1, "Subject is required"),
  body: z.string().min(1, "Body is required"),
})

export const UpdateCampaignSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  subject: z.string().min(1, "Subject is required").optional(),
  body: z.string().min(1, "Body is required").optional(),
})

export const UpdateCampaignRecipientsSchema = z.object({
  emails: z.array(z.string().email("Invalid email")),
})

export const CreateRecipientSchema = z.object({
  email: z.string().email("Invalid email"),
  name: z.string().optional(),
})

export const ScheduleCampaignSchema = z.object({
  scheduled_at: z.string().datetime("Must be a valid ISO timestamp"),
})

export type RegisterPayload = z.infer<typeof RegisterSchema>
export type LoginPayload = z.infer<typeof LoginSchema>
export type CreateCampaignPayload = z.infer<typeof CreateCampaignSchema>
export type UpdateCampaignPayload = z.infer<typeof UpdateCampaignSchema>
export type UpdateCampaignRecipientsPayload = z.infer<typeof UpdateCampaignRecipientsSchema>
export type CreateRecipientPayload = z.infer<typeof CreateRecipientSchema>
export type ScheduleCampaignPayload = z.infer<typeof ScheduleCampaignSchema>
