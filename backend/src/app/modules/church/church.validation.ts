import { z } from 'zod';

const createChurchZodSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Church name is required' }).min(2),
    slug: z.string().optional(),
    logo_url: z.string().optional(),
    cover_image_url: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    country: z.string().optional(),
    contact_email: z.string().email().optional().or(z.literal('')),
    contact_phone: z.string().optional(),
    website: z.string().optional(),
    mission_statement: z.string().optional(),
    vision_statement: z.string().optional(),
    sunday_service_time: z.string().optional(),
  }),
});

const registerChurchZodSchema = z.object({
  body: z.object({
    churchName: z.string({ required_error: 'Church name is required' }).min(2),
    city: z.string().optional(),
    country: z.string().optional(),
    address: z.string().optional(),
    logo_url: z.string().optional(),
    adminName: z.string({ required_error: 'Admin name is required' }).min(2),
    email: z.string({ required_error: 'Admin email is required' }).email(),
    password: z.string({ required_error: 'Password is required' }).min(8),
    phone: z.string().optional(),
  }),
});

const updateChurchZodSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    slug: z.string().optional(),
    logo_url: z.string().optional(),
    cover_image_url: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    country: z.string().optional(),
    contact_email: z.string().email().optional().or(z.literal('')),
    contact_phone: z.string().optional(),
    website: z.string().optional(),
    mission_statement: z.string().optional(),
    vision_statement: z.string().optional(),
    sunday_service_time: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const ChurchValidation = {
  createChurchZodSchema,
  registerChurchZodSchema,
  updateChurchZodSchema,
};
