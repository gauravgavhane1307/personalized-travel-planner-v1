export const TRAVEL_STYLES = [
  { value: "relaxed", label: "Relaxed", description: "Slow mornings, scenic cafes, and unhurried days" },
  { value: "adventure", label: "Adventure", description: "Outdoor trails, active excursions, and hidden gems" },
  { value: "luxury", label: "Luxury", description: "Boutique stays, fine dining, and private tours" },
  { value: "budget", label: "Budget", description: "Smart transit, street eats, and free cultural sites" },
  { value: "balanced", label: "Balanced", description: "Iconic sights mixed with local neighborhood time" },
];

export const TRAVEL_PACES = [
  { value: "relaxed", label: "Relaxed", hint: "2-3 stops/day" },
  { value: "moderate", label: "Moderate", hint: "3-4 stops/day" },
  { value: "packed", label: "Packed", hint: "5+ stops/day" },
];

export const INTEREST_OPTIONS = [
  "Nature",
  "Beaches",
  "Food & Dining",
  "Culture",
  "History",
  "Shopping",
  "Nightlife",
  "Museums & Art",
  "Architecture",
  "Wellness",
  "Local Markets",
  "Photography",
];

export const DIETARY_OPTIONS = [
  "Vegetarian",
  "Vegan",
  "Halal",
  "Kosher",
  "Gluten-Free",
  "Dairy-Free",
  "Nut-Free",
  "Pescatarian",
];

export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "INR", "SGD"];

export const TRIP_STATUSES = ["draft", "planned", "active", "completed", "archived"];

// Editorial destination showcase data for the public marketing Landing Page only.
export const FEATURED_DESTINATIONS = [
  {
    name: "Kyoto",
    country: "Japan",
    tag: "Culture & Heritage",
    duration: "5 Days",
    summary: "Bamboo groves, lantern-lit Higashiyama alleys, and tranquil Zen gardens.",
    imageUrl:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Amalfi Coast",
    country: "Italy",
    tag: "Coastal Escape",
    duration: "4 Days",
    summary: "Cliffside lemon terraces, coastal ferry hops, and sunset trattorias.",
    imageUrl:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Lisbon",
    country: "Portugal",
    tag: "Food & City",
    duration: "4 Days",
    summary: "Pastel tram hills, Atlantic miradouros, and vibrant tile-lined plazas.",
    imageUrl:
      "https://images.unsplash.com/photo-1585208798174-6cedd86e019a?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Queenstown",
    country: "New Zealand",
    tag: "Adventure",
    duration: "6 Days",
    summary: "Alpine peaks, glacial fjords, and crisp lakeside trails.",
    imageUrl:
      "https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=900&q=80",
  },
];
