import type { StartingLists } from './packing'

// Built-in starting lists. Copied into My starting lists the first time the app opens.
export const BUILT_IN_LISTS: StartingLists = {
  always: [
    'Medications',
    'Contacts',
    'Glasses',
    'Toothbrush',
    'Toothpaste',
    'Sunnies',
    'Face sunscreen',
    'Headphones',
    'Phone charger',
    'Jewelry',
  ],
  cold: ['Warm coat', 'Sweater', 'Scarf', 'Gloves', 'Beanie', 'Thermal layer'],
  warm: ['Light jacket', 'Long-sleeve top', 'Jeans'],
  hot: ['Body sunscreen', 'Sun hat', 'Sandals', 'Water bottle'],
  flying: ['Passport or ID', 'Neck pillow'],
  drivingThere: ["Driver's license", 'Car phone charger', 'Snacks for the road'],
  walking: ['Comfortable walking shoes', 'Blister plasters', 'Day bag'],
  drivingAround: ["Driver's license", 'Car phone charger', 'Phone mount'],
  activities: [
    { id: 'beach', name: 'Beach', items: ['Swimsuit', 'Beach towel', 'Body sunscreen', 'Flip-flops', 'After-sun lotion'] },
    { id: 'hiking', name: 'Hiking', items: ['Hiking boots', 'Daypack', 'Water bottle', 'Rain shell'] },
    { id: 'city-walking', name: 'City walking', items: ['Comfortable walking shoes', 'Crossbody bag', 'Portable battery'] },
    { id: 'nice-dinners', name: 'Nice dinners', items: ['Dinner outfit', 'Dress shoes'] },
    { id: 'swimming', name: 'Swimming', items: ['Swimsuit', 'Goggles', 'Swim cap'] },
    { id: 'business-meetings', name: 'Business meetings', items: ['Laptop', 'Laptop charger', 'Work outfit', 'Notebook'] },
  ],
}

// Which built-in items are clothes and which are shoes. Anything else is an accessory.
export const BUILT_IN_CLOTHES = [
  'Warm coat', 'Sweater', 'Scarf', 'Gloves', 'Beanie', 'Thermal layer',
  'Light jacket', 'Long-sleeve top', 'Jeans', 'Sun hat',
  'Swimsuit', 'Rain shell', 'Dinner outfit', 'Work outfit',
]
export const BUILT_IN_SHOES = ['Sandals', 'Flip-flops', 'Hiking boots', 'Comfortable walking shoes', 'Dress shoes']
