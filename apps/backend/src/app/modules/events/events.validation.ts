import { z } from 'zod';

const createEventCategoryZodSchema = z.object({
  body: z.object({
    label: z.string({ required_error: 'Label is required' }),
    color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Must be a valid hex color'),
    sortOrder: z.number().optional(),
  }),
});

const updateEventCategoryZodSchema = z.object({
  body: z.object({
    label: z.string().optional(),
    color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Must be a valid hex color').optional(),
    sortOrder: z.number().optional(),
  }),
});

// Google Maps share or place links: maps.app.goo.gl, goo.gl/maps,
// google.<tld>/maps, maps.google.<tld>.
export const isGoogleMapsLink = (value: string): boolean => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    const path = url.pathname.toLowerCase();
    if (host === 'maps.app.goo.gl') return true;
    if (host === 'goo.gl') return path.startsWith('/maps');
    if (/^maps\.google\.[a-z.]+$/.test(host)) return true;
    if (/^(www\.)?google\.[a-z.]+$/.test(host)) return path.startsWith('/maps');
    return false;
  } catch {
    return false;
  }
};

const locationMapLinkSchema = z
  .union([
    z.literal(''),
    z.string().trim().refine(isGoogleMapsLink, 'Please paste a Google Maps link'),
  ])
  .optional();

const createEventZodSchema = z.object({
  body: z.object({
    title: z.string({ required_error: 'Title is required' }),
    categoryId: z.string({ required_error: 'Category ID is required' }),
    date: z.string({ required_error: 'Date is required' }),
    time: z.string({ required_error: 'Time is required' }),
    location: z.string({ required_error: 'Location is required' }),
    description: z.string({ required_error: 'Description is required' }),
    image: z.string().optional(),
    onlineLink: z.union([z.literal(''), z.string().trim().url('Must be a valid link').startsWith('https://', 'Link must start with https://')]).optional(),
    locationMapLink: locationMapLinkSchema,
    isDraft: z.boolean().optional(),
  }),
});

const updateEventZodSchema = z.object({
  body: z.object({
    title: z.string().optional(),
    categoryId: z.string().optional(),
    date: z.string().optional(),
    time: z.string().optional(),
    location: z.string().optional(),
    description: z.string().optional(),
    image: z.string().optional(),
    onlineLink: z.union([z.literal(''), z.string().trim().url('Must be a valid link').startsWith('https://', 'Link must start with https://')]).optional(),
    locationMapLink: locationMapLinkSchema,
    isDraft: z.boolean().optional(),
  }),
});



export const EventsValidation = {
  createEventCategoryZodSchema,
  updateEventCategoryZodSchema,
  createEventZodSchema,
  updateEventZodSchema,

};
