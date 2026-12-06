export const flowAvatars = [
  { id: 'lattice', color: 'amber', fa: 'گره', en: 'Lattice', hex: '#f59e0b', form: 'rounded cubic amber core with three large graph nodes embedded in its front face and two small ivory eyes', motion: 'graph nodes light in sequence as it rolls gently around a single axis and returns' },
  { id: 'vector', color: 'coral', fa: 'بردار', en: 'Vector', hex: '#ef4444', form: 'upright coral arrowhead with broad rounded shoulders and two ivory eyes', motion: 'leans forward as a short displacement line extends and retracts beneath it' },
  { id: 'ember', color: 'tangerine', fa: 'اخگر', en: 'Ember', hex: '#f97316', form: 'low asymmetrical tangerine flame made of two solid glass lobes and two ivory eyes', motion: 'the upper lobe bends sideways twice like a small flame before settling' },
  { id: 'sunlet', color: 'honey', fa: 'خورشیدک', en: 'Sunlet', hex: '#eab308', form: 'honey-gold sun disk with six blunt petal rays and two ivory eyes', motion: 'six rays fold in, flare out once, and return to their resting size' },
  { id: 'proof', color: 'lime', fa: 'برهان', en: 'Proof', hex: '#84cc16', form: 'three offset lime domino slabs forming one friendly stair-step character with ivory eyes on the top step', motion: 'the steps lift one after another and slot back into the original staircase' },
  { id: 'pendulum', color: 'emerald', fa: 'آونگ', en: 'Pendulum', hex: '#10b981', form: 'emerald inverted U arch housing a teardrop pendulum with two ivory eyes on the bob', motion: 'the eyed bob swings gently left and right under the stationary arch' },
  { id: 'ripple', color: 'teal', fa: 'موجک', en: 'Ripple', hex: '#14b8a6', form: 'teal droplet with a flat circular ripple ring at its base and two ivory eyes', motion: 'the ring expands and contracts while the droplet makes a soft vertical bounce' },
  { id: 'sprout', color: 'jade', fa: 'شاخه', en: 'Sprout', hex: '#059669', form: 'dark jade branching Y with three thick ends and tiny ivory eyes at the fork', motion: 'the two upper branches gently bend apart and together while the trunk stays still' },
  { id: 'pulse', color: 'crimson', fa: 'تپش', en: 'Pulse', hex: '#e11d48', form: 'crimson rounded heart with a single inset glass seam and two ivory eyes', motion: 'two rhythmic beats make the body swell slightly and settle to the original pose' },
  { id: 'petal', color: 'rose', fa: 'گلبرگ', en: 'Petal', hex: '#ec4899', form: 'four rose-pink rounded petals enclosing a small central face with two ivory eyes', motion: 'petals fold around the face in a slow blink and open back up' },
  { id: 'prism', color: 'fuchsia', fa: 'منشور', en: 'Prism', hex: '#d946ef', form: 'floating magenta translucent triangular prism, point down, with two small bright eyes', motion: 'rotates a quarter turn and back while a highlight glides across its bevels' },
  { id: 'coil', color: 'copper', fa: 'فنر', en: 'Coil', hex: '#ea580c', form: 'broad copper spring with three chunky turns and a little rounded face on its cap', motion: 'compresses and springs up gently once without leaving the central area' },
  { id: 'cog', color: 'bronze', fa: 'چرخ‌دنده', en: 'Cog', hex: '#a16207', form: 'antique bronze six-tooth gear with a rotating outer ring and small ivory eyes in its center cap', motion: 'outer teeth turn slowly by exactly one tooth as the face stays upright' },
  { id: 'anchor', color: 'espresso', fa: 'وزنه', en: 'Anchor', hex: '#78350f', form: 'tall dark chestnut rounded trapezoid laboratory weight with a bright oval top handle and ivory eyes', motion: 'rocks gently on two lower corners before becoming still' },
  { id: 'folio', color: 'sand', fa: 'برگ', en: 'Folio', hex: '#d6b88d', form: 'pale sand ceramic open book with a big center valley and a friendly dark pair of eyes', motion: 'two pages rise and close partway, then spread back to the original angle' },
  { id: 'orbit', color: 'silver', fa: 'مدار', en: 'Orbit', hex: '#a1a1aa', form: 'bright brushed silver sphere with two dark eyes enclosed by one thick oval silver ring', motion: 'the ring tilts over and under the face in a repeating gyroscope motion' },
  { id: 'eclipse', color: 'graphite', fa: 'گرفت', en: 'Eclipse', hex: '#52525b', form: 'matte charcoal crescent with a sharp light-gray rim and two small white eyes offset in the wide side', motion: 'a tiny graphite moon slides into the open crescent and glides back out' },
  { id: 'facet', color: 'ruby', fa: 'نگین', en: 'Facet', hex: '#be123c', form: 'deep ruby hexagonal jewel with wide bevels and two ivory eyes inset near the center', motion: 'turns a little on its diagonal axis as one highlight travels across the facets, then returns' },
  { id: 'seed', color: 'pistachio', fa: 'دانه', en: 'Seed', hex: '#4ade80', form: 'pistachio-green seed pod with a split top and two ivory eyes on the lower half', motion: 'the top opens to reveal one round glowing seed, then closes gently' },
  { id: 'comet', color: 'peach', fa: 'دنباله', en: 'Comet', hex: '#fb923c', form: 'light peach round comet head with ivory eyes and a short attached curved tail sweeping to the upper right', motion: 'traces a tiny figure eight with the tail following through, returning to its starting pose' },
] as const;

export type FlowAvatarId = (typeof flowAvatars)[number]['id'];

export function getFlowAvatar(id: string | null | undefined) {
  return flowAvatars.find((avatar) => avatar.id === id);
}

export function getFlowAvatarAsset(id: FlowAvatarId, format: 'mp4' | 'webp') {
  return `/assets/flow/mascots/${id}.${format}`;
}
