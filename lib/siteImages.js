// Every replaceable picture on the site. The admin can swap any of them
// from Admin → Images; the default file is used until then.

export const SITE_IMAGES = [
  {
    id: 'feature_signals',
    label: 'Quality signals',
    where: 'Why us · card 1',
    fallback: '/media/feature-signals.webp',
  },
  {
    id: 'feature_group',
    label: 'Members-only group',
    where: 'Why us · card 2',
    fallback: '/media/feature-group.webp',
  },
  {
    id: 'feature_proven',
    label: 'Proven members',
    where: 'Why us · card 3',
    fallback: '/media/feature-proven.webp',
  },
  {
    id: 'feature_support',
    label: 'Expert support',
    where: 'Why us · card 4',
    fallback: '/media/feature-support.webp',
  },
  {
    id: 'feature_education',
    label: 'Free education',
    where: 'Why us · card 5',
    fallback: '/media/feature-education.webp',
  },
  {
    id: 'feature_fast',
    label: 'Fast response',
    where: 'Why us · card 6',
    fallback: '/media/feature-fast.webp',
  },
];

export const SITE_IMAGE_IDS = SITE_IMAGES.map((i) => i.id);

export function defaultImage(id) {
  return SITE_IMAGES.find((i) => i.id === id)?.fallback || '';
}
