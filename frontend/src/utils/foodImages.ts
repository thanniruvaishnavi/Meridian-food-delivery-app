// Curated high-res Zomato-grade food imagery dictionary

// SVG Data-URI Fallbacks guaranteed to render 100% offline without any network failure
export const SVG_FOOD_FALLBACKS: Record<string, string> = {
  Pizzas: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%23ea580c"/><stop offset="100%" stop-color="%239a3412"/></linearGradient></defs><rect width="400" height="300" fill="%231e293b"/><circle cx="200" cy="150" r="100" fill="%23f59e0b"/><circle cx="200" cy="150" r="85" fill="%23dc2626"/><circle cx="170" cy="130" r="14" fill="%237f1d1d"/><circle cx="230" cy="130" r="14" fill="%237f1d1d"/><circle cx="200" cy="180" r="14" fill="%237f1d1d"/><circle cx="190" cy="120" r="8" fill="%23fef08a"/><circle cx="220" cy="165" r="8" fill="%23fef08a"/><circle cx="165" cy="165" r="8" fill="%23fef08a"/><text x="200" y="275" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Gourmet Pizza</text></svg>`,
  Burgers: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%231e293b"/><path d="M130,120 Q200,60 270,120 Z" fill="%23d97706"/><rect x="120" y="125" width="160" height="14" rx="7" fill="%2316a34a"/><rect x="125" y="145" width="150" height="22" rx="6" fill="%2378350f"/><rect x="120" y="172" width="160" height="12" rx="4" fill="%23eab308"/><path d="M130,190 L270,190 Q200,225 130,190 Z" fill="%23d97706"/><text x="200" y="260" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Artisan Burger</text></svg>`,
  Sushi: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%231e293b"/><rect x="130" y="120" width="140" height="60" rx="20" fill="%230f172a" stroke="%23334155" stroke-width="4"/><ellipse cx="200" cy="150" rx="55" ry="22" fill="%23f8fafc"/><ellipse cx="200" cy="150" rx="30" ry="12" fill="%23f97316"/><text x="200" y="240" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Fresh Sushi & Rolls</text></svg>`,
  Desserts: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%231e293b"/><path d="M150,180 L250,180 L230,120 L170,120 Z" fill="%2378350f"/><path d="M165,120 Q200,80 235,120 Z" fill="%23ec4899"/><circle cx="200" cy="85" r="10" fill="%23ef4444"/><text x="200" y="240" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Sweet Delights</text></svg>`,
  Drinks: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%231e293b"/><path d="M160,80 L240,80 L220,200 L180,200 Z" fill="%230284c7" opacity="0.8"/><line x1="200" y1="50" x2="225" y2="150" stroke="%23f43f5e" stroke-width="6" stroke-linecap="round"/><text x="200" y="250" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Refreshing Beverage</text></svg>`,
  Sides: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%231e293b"/><rect x="140" y="110" width="12" height="70" fill="%23eab308" transform="rotate(-15 140 110)"/><rect x="165" y="95" width="12" height="85" fill="%23eab308"/><rect x="190" y="100" width="12" height="80" fill="%23eab308" transform="rotate(10 190 100)"/><rect x="215" y="105" width="12" height="75" fill="%23eab308" transform="rotate(20 215 105)"/><path d="M130,170 L270,170 L250,220 L150,220 Z" fill="%23dc2626"/><text x="200" y="260" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Sides & Starters</text></svg>`,
  Default: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="%231e293b"/><circle cx="200" cy="140" r="60" fill="%23f97316" opacity="0.3"/><circle cx="200" cy="140" r="45" fill="%23f97316" opacity="0.6"/><text x="200" y="240" font-family="sans-serif" font-weight="bold" font-size="16" fill="%2394a3b8" text-anchor="middle">Delicious Cuisine</text></svg>`
}

export const RESTAURANT_COVERS: Record<string, { banner: string; logo: string; offers: string[]; rating: number; reviews: string; avgTime: string }> = {
  'Pizza Palace': {
    banner: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=200&q=80',
    offers: ['FLAT 50% OFF up to $10', 'Free Garlic Bread on orders above $30'],
    rating: 4.6,
    reviews: '1.2k+ ratings',
    avgTime: '20-25 mins'
  },
  'Burger Hub': {
    banner: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80',
    offers: ['Buy 1 Get 1 Free on Smash Burgers', '10% OFF with Meridian Pay'],
    rating: 4.8,
    reviews: '2.5k+ ratings',
    avgTime: '15-20 mins'
  },
  'Sushi Garden': {
    banner: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=200&q=80',
    offers: ['Complimentary Miso Soup', 'FLAT $5 OFF on Gourmet Platters'],
    rating: 4.9,
    reviews: '850+ ratings',
    avgTime: '25-30 mins'
  }
}

export const FALLBACK_RESTAURANT_BANNER = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80'

export const FOOD_DISH_IMAGES: Record<string, string> = {
  // Pizza Palace
  'Margherita Pizza': 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=800&q=80',
  'Pepperoni Pizza': 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80',
  'BBQ Chicken Pizza': 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
  'Veggie Supreme': 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
  'Garlic Bread': 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=800&q=80',
  'Caesar Salad': 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80',
  'Tiramisu': 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80',
  'Pasta Arrabiata': 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?auto=format&fit=crop&w=800&q=80',
  'Lasagna': 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=800&q=80',
  'Soft Drink': 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80',

  // Burger Hub
  'Classic Burger': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  'Double Smash Burger': 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80',
  'Crispy Chicken Burger': 'https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?auto=format&fit=crop&w=800&q=80',
  'Veggie Burger': 'https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=800&q=80',
  'Loaded Fries': 'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=800&q=80',
  'Onion Rings': 'https://images.unsplash.com/photo-1639024471287-032f66071276?auto=format&fit=crop&w=800&q=80',
  'Milkshake': 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80',
  'Brownie': 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
  'Buffalo Wings': 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80',
  'Coleslaw': 'https://images.unsplash.com/photo-1625944525533-473f1a3d54e7?auto=format&fit=crop&w=800&q=80',

  // Sushi Garden
  'Salmon Nigiri (6pc)': 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=800&q=80',
  'Tuna Maki (8pc)': 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80',
  'Dragon Roll': 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=800&q=80',
  'Ramen': 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
  'Gyoza (6pc)': 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=800&q=80',
  'Edamame': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
  'Miso Soup': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
  'Tempura Udon': 'https://images.unsplash.com/photo-1618841557871-b4664fbf0cb3?auto=format&fit=crop&w=800&q=80',
  'Matcha Ice Cream': 'https://images.unsplash.com/photo-1505394033641-40c6ad1178d7?auto=format&fit=crop&w=800&q=80',
  'Green Tea': 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80',
}

const CATEGORY_FALLBACKS: Record<string, string> = {
  Pizzas: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
  Burgers: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  Sushi: 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=800&q=80',
  Rolls: 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=800&q=80',
  Noodles: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
  Sides: 'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=800&q=80',
  Starters: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80',
  Desserts: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80',
  Drinks: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80',
  Pasta: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?auto=format&fit=crop&w=800&q=80',
}

export function getFoodImage(name: string, category: string, existingUrl?: string): string {
  if (existingUrl && existingUrl.startsWith('http')) return existingUrl
  if (FOOD_DISH_IMAGES[name]) return FOOD_DISH_IMAGES[name]
  if (CATEGORY_FALLBACKS[category]) return CATEGORY_FALLBACKS[category]
  return SVG_FOOD_FALLBACKS[category] || SVG_FOOD_FALLBACKS.Default
}

export function getFallbackImage(category: string): string {
  return SVG_FOOD_FALLBACKS[category] || SVG_FOOD_FALLBACKS.Default
}

const NON_VEG_KEYWORDS = [
  'chicken', 'pepperoni', 'beef', 'meat', 'wings', 'salmon', 'tuna', 'prawn', 'pork', 'bacon', 'fish', 'tempura udon'
]

export function isNonVegItem(name: string, category: string): boolean {
  const lowerName = name.toLowerCase()
  const lowerCat = category.toLowerCase()
  if (lowerCat.includes('sushi') || lowerCat.includes('rolls')) {
    if (lowerName.includes('edamame') || lowerName.includes('avocado')) return false
    return true
  }
  return NON_VEG_KEYWORDS.some(k => lowerName.includes(k))
}

export function getRestaurantBanner(name: string): string {
  return RESTAURANT_COVERS[name]?.banner || FALLBACK_RESTAURANT_BANNER
}

export function getRestaurantOffers(name: string): string[] {
  return RESTAURANT_COVERS[name]?.offers || ['FLAT 20% OFF on all orders', 'Free delivery on orders above $25']
}
