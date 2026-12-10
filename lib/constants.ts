export const ITEM_CATEGORIES = [
  'bottle',
  'phone',
  'wallet',
  'keys',
  'bag',
  'ID card',
  'earphones',
  'laptop',
  'book',
  'other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface CampusSpot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  isSafeHandoff?: boolean;
  description?: string;
}

// Default campus coordinates (centered around a realistic university campus)
export const CAMPUS_CENTER: [number, number] = [37.4275, -122.1697];

export const CAMPUS_SPOTS: CampusSpot[] = [
  {
    id: 'library',
    name: 'Main Library',
    lat: 37.4282,
    lng: -122.1705,
    isSafeHandoff: true,
    description: '24/7 Front Help Desk (CCTV monitored)',
  },
  {
    id: 'canteen',
    name: 'Central Canteen',
    lat: 37.4268,
    lng: -122.1692,
    isSafeHandoff: true,
    description: 'Main dining hall entrance by info kiosk',
  },
  {
    id: 'block-a',
    name: 'Block A (Engineering)',
    lat: 37.4288,
    lng: -122.1721,
    isSafeHandoff: false,
  },
  {
    id: 'block-b',
    name: 'Block B (Sciences)',
    lat: 37.4279,
    lng: -122.1731,
    isSafeHandoff: false,
  },
  {
    id: 'security-desk',
    name: 'Campus Security Desk',
    lat: 37.4261,
    lng: -122.1684,
    isSafeHandoff: true,
    description: 'Main Gate Security Office (24/7 staffed)',
  },
  {
    id: 'student-union',
    name: 'Student Union Lobby',
    lat: 37.4273,
    lng: -122.1678,
    isSafeHandoff: true,
    description: 'Ground floor reception counter',
  },
  {
    id: 'sports-complex',
    name: 'Sports Complex',
    lat: 37.4254,
    lng: -122.1712,
    isSafeHandoff: false,
  },
  {
    id: 'auditorium',
    name: 'Main Auditorium',
    lat: 37.4293,
    lng: -122.1688,
    isSafeHandoff: false,
  },
];

export const COMMON_COLORS = [
  'blue',
  'black',
  'white',
  'silver',
  'red',
  'green',
  'yellow',
  'pink',
  'purple',
  'brown',
  'gray',
  'orange',
  'gold',
] as const;

export const HOLDER_OPTIONS = [
  { value: 'finder', label: 'With Finder (Me)' },
  { value: 'security_desk', label: 'Campus Security Desk' },
  { value: 'library_counter', label: 'Library Front Counter' },
] as const;

export const CASE_STATUSES = [
  'reported',
  'matched',
  'verified',
  'meetup_scheduled',
  'returned',
] as const;

export type CaseStatus = (typeof CASE_STATUSES)[number];
