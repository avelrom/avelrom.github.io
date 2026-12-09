import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const noticias = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/noticias' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    image: z.string().optional(),
    dark: z.boolean().default(false),
    territorio: z.string().default('Andalucía'),
    tema: z.string().default('General'),
    draft: z.boolean().default(false),
  }),
});

export const collections = { noticias };
