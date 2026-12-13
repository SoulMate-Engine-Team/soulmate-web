// Zod schemas for every request body / query string the API accepts
const { z } = require('zod');

// Only http(s) links are accepted, so a "javascript:" URL can never end up in an href
const httpUrl = z.url({ protocol: /^https?$/, message: 'Must be an http(s) link' }).max(500);
const optionalUrl = z
  .union([z.literal(''), httpUrl])
  .nullish()
  .transform((v) => v || null);

const moduleList = z.array(z.string().max(48)).max(20).default([]);
const csv = z
  .string()
  .optional()
  .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []));

const register = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'At least 3 characters')
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Letters, numbers, _ and - only'),
  email: z.email('Enter a valid email').max(255),
  password: z.string().min(8, 'At least 8 characters').max(128),
  displayName: z.string().trim().min(1).max(80).optional()
});

const login = z.object({
  login: z.string().trim().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password')
});

const profileUpdate = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  bio: z.string().max(1000).optional(),
  githubUrl: z
    .union([z.literal(''), httpUrl.refine((u) => /^https?:\/\/(www\.)?github\.com\//i.test(u), 'Must be a github.com link')])
    .optional()
});

const passwordChange = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'At least 8 characters').max(128)
});

const game = z
  .object({
    title: z.string().trim().min(2).max(100),
    tagline: z.string().trim().max(160).default(''),
    description: z.string().max(20000).default(''),
    coverImageId: z.number().int().positive().nullish().transform((v) => v ?? null),
    coverImageUrl: optionalUrl,
    githubUrl: optionalUrl,
    windowsUrl: optionalUrl,
    linuxUrl: optionalUrl,
    videoUrl: optionalUrl,
    version: z.string().trim().max(32).default('1.0.0'),
    modules: moduleList,
    isOfficial: z.boolean().optional()
  })
  .refine((g) => g.windowsUrl || g.linuxUrl || g.githubUrl, {
    message: 'Add at least one download link or the GitHub source link',
    path: ['windowsUrl']
  });

const gameQuery = z.object({
  search: z.string().trim().max(100).optional(),
  modules: csv,
  official: z.enum(['true', 'false']).optional().transform((v) => (v === undefined ? undefined : v === 'true')),
  sort: z.enum(['featured', 'downloads', 'rating', 'newest', 'title']).default('featured')
});

const review = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().max(2000).default('')
});

const tutorial = z.object({
  title: z.string().trim().min(4).max(140),
  summary: z.string().trim().max(280).default(''),
  content: z.string().min(20, 'Write at least a few lines').max(100000),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  estimatedMinutes: z.coerce.number().int().min(1).max(600).default(15),
  modules: moduleList
});

const tutorialQuery = z.object({
  search: z.string().trim().max(100).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  module: z.string().max(48).optional(),
  sort: z.enum(['newest', 'popular', 'difficulty', 'title']).default('difficulty')
});

const comment = z.object({ body: z.string().trim().min(1, 'Comment is empty').max(2000) });

const changelog = z.object({
  version: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(200),
  body: z.string().max(20000).default(''),
  releaseDate: z.iso.date().optional(),
  isPublished: z.boolean().default(true)
});

const gameStatus = z.object({
  status: z.enum(['pending', 'approved', 'featured', 'rejected']),
  reason: z.string().trim().max(500).optional()
});

const roleChange = z.object({ role: z.enum(['developer', 'admin']) });

module.exports = {
  register, login, profileUpdate, passwordChange,
  game, gameQuery, review,
  tutorial, tutorialQuery, comment,
  changelog, gameStatus, roleChange
};
