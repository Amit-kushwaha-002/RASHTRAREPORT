import crypto from 'crypto';
import { Category } from '../models/Category.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { User } from '../models/User.js';

export const DEFAULT_CATEGORIES = [
  {
    name: 'India',
    nameHi: 'भारत',
    slug: 'india',
    description: 'National policy, infrastructure, governance, and society across Indian states.',
    displayOrder: 1,
  },
  {
    name: 'World',
    nameHi: 'विश्व',
    slug: 'world',
    description: 'Global diplomacy, multilateral shifts, climate treaties, and international reporting.',
    displayOrder: 2,
  },
  {
    name: 'Politics',
    nameHi: 'राजनीति',
    slug: 'politics',
    description: 'Parliamentary debates, federal dynamics, electoral reforms, and public institutions.',
    displayOrder: 3,
  },
  {
    name: 'Madhya Pradesh',
    nameHi: 'मध्य प्रदेश',
    slug: 'madhya-pradesh',
    description: 'Dedicated reporting from Bhopal, Indore, Gwalior, Jabalpur, and rural heartlands.',
    displayOrder: 4,
  },
  {
    name: 'Business',
    nameHi: 'व्यापार',
    slug: 'business',
    description: 'Macroeconomics, RBI policy, manufacturing corridors, startups, and capital markets.',
    displayOrder: 5,
  },
  {
    name: 'Technology',
    nameHi: 'तकनीक',
    slug: 'technology',
    description: 'Digital public infrastructure, AI governance, semiconductors, and cybersecurity.',
    displayOrder: 6,
  },
  {
    name: 'Sports',
    nameHi: 'खेल',
    slug: 'sports',
    description: 'Cricket analytics, Olympic training pathways, grassroots athletics, and chess.',
    displayOrder: 7,
  },
  {
    name: 'Entertainment',
    nameHi: 'मनोरंजन',
    slug: 'entertainment',
    description: 'Regional cinema, independent streaming, classical arts, and cultural preservation.',
    displayOrder: 8,
  },
  {
    name: 'Science',
    nameHi: 'विज्ञान',
    slug: 'science',
    description: 'Space missions, oceanography, renewable physics, and indigenous research.',
    displayOrder: 9,
  },
  {
    name: 'Health',
    nameHi: 'स्वास्थ्य',
    slug: 'health',
    description: 'Public healthcare networks, clinical breakthroughs, nutrition, and air quality.',
    displayOrder: 10,
  },
  {
    name: 'Opinion',
    nameHi: 'विचार',
    slug: 'opinion',
    description: 'Longform essays, policy critiques, and diverse perspectives from independent columnists.',
    displayOrder: 11,
  },
];

let inFlightBootstrap = null;

/**
 * Idempotently ensures baseline editorial categories, site settings, and a wire-desk
 * attribution account exist so a fresh production database can ingest and serve news immediately.
 */
export async function ensureNewsroomBootstrap() {
  if (inFlightBootstrap) return inFlightBootstrap;

  inFlightBootstrap = (async () => {
    const existingCount = await Category.countDocuments({ isActive: true });
    if (existingCount === 0) {
      await Category.bulkWrite(
        DEFAULT_CATEGORIES.map((cat) => ({
          updateOne: {
            filter: { slug: cat.slug },
            update: { $setOnInsert: { ...cat, isActive: true } },
            upsert: true,
          },
        }))
      );
    }

    const [settingsCount, staffUser] = await Promise.all([
      SiteSettings.countDocuments(),
      User.findOne({ role: { $in: ['admin', 'editor'] } }).select('_id').lean(),
    ]);

    if (settingsCount === 0) {
      await SiteSettings.create({});
    }

    let wireAuthorId = staffUser?._id || null;
    if (!wireAuthorId) {
      const existingWire = await User.findOne({ email: 'wire-desk@rashtrareport.local' })
        .select('_id')
        .lean();
      if (existingWire) {
        wireAuthorId = existingWire._id;
      } else {
        const disabledHash = `!disabled!${crypto.randomBytes(32).toString('hex')}`;
        const created = await User.create({
          name: 'RASHTRAREPORT Wire Desk',
          email: 'wire-desk@rashtrareport.local',
          passwordHash: disabledHash,
          role: 'editor',
          bio: 'National and global live-wire editorial desk.',
        });
        wireAuthorId = created._id;
      }
    }

    return { wireAuthorId };
  })().finally(() => {
    inFlightBootstrap = null;
  });

  return inFlightBootstrap;
}
