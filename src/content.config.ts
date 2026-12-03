import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES } from './config';

// Frontmatter `slug` becomes the entry id and the URL segment.
const products = defineCollection({
  loader: glob({ base: './src/content/products', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      category: z.enum(CATEGORIES),
      price: z.number().int().positive(), // MUR
      images: z.array(image()).min(1),
      description: z.string(),
      stock: z.enum(['in-stock', 'low-stock', 'out-of-stock']),
      careLevel: z.enum(['easy', 'moderate', 'expert']).optional(),
      light: z.enum(['low', 'indirect', 'full-sun']).optional(),
      water: z.enum(['low', 'moderate', 'high']).optional(),
      placeholder: z.boolean().default(false),
      fr: z.object({ name: z.string(), description: z.string() }),
    }),
});

// One file per language: guides/en/<guide>.md and guides/fr/<guide>.md.
const guides = defineCollection({
  loader: glob({ base: './src/content/guides', pattern: '**/*.md' }),
  schema: z.object({
    guide: z.string(),
    lang: z.enum(['en', 'fr']),
    title: z.string(),
    description: z.string(),
    products: z.array(z.string()).default([]),
  }),
});

export const collections = { products, guides };
