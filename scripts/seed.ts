import { getDb } from '../db/index.ts';
import { encryptSecret } from '../lib/crypto.ts';
import { generateSvgThumbnail } from '../lib/svg-placeholder.ts';
import { runMatchingForItem } from '../lib/matching/engine.ts';
import bcrypt from 'bcryptjs';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

interface SeedItem {
  id: string;
  caseNumber: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  description: string;
  colors: string[];
  brand: string;
  eventTime: string;
  locationName: string;
  lat: number;
  lng: number;
  currentHolder?: string;
  secrets?: string[];
  hiddenDetail?: string;
  reporterId: string;
  reporterName: string;
  status?: string;
}

const SEED_ITEMS: SeedItem[] = [
  // Signature Demo Scenario: Blue Water Bottle at Main Library
  {
    id: 'item_lost_bottle_demo',
    caseNumber: 'CASE-2026-0041',
    type: 'lost',
    title: 'Blue Insulated Water Bottle',
    category: 'bottle',
    description: 'Navy blue 32oz stainless steel water bottle left on the 2nd floor silent study desk.',
    colors: ['blue'],
    brand: 'HydroFlask',
    eventTime: hoursAgo(6),
    locationName: 'Main Library',
    lat: 37.4282,
    lng: -122.1705,
    secrets: [
      'NASA astronaut sticker on the bottom',
      'Small dent near the base on the right side',
    ],
    reporterId: 'usr_demo_student',
    reporterName: 'Maya Lin',
  },
  {
    id: 'item_found_bottle_demo',
    caseNumber: 'CASE-2026-0042',
    type: 'found',
    title: 'Navy HydroFlask Tumbler',
    category: 'bottle',
    description: 'Found a dark blue insulated flask near the 2nd floor library reading tables.',
    colors: ['navy'],
    brand: 'HydroFlask',
    eventTime: hoursAgo(4),
    locationName: 'Main Library',
    lat: 37.4283,
    lng: -122.1704,
    currentHolder: 'library_counter',
    hiddenDetail: 'Has a NASA astronaut sticker on the bottom and a small dent near the base',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
  },
  // 23 more realistic campus items
  {
    id: 'item_lost_airpods',
    caseNumber: 'CASE-2026-0043',
    type: 'lost',
    title: 'White Apple AirPods Pro',
    category: 'earphones',
    description: 'White wireless earbuds in charging case, dropped near the Central Canteen coffee counter.',
    colors: ['white'],
    brand: 'Apple',
    eventTime: hoursAgo(12),
    locationName: 'Central Canteen',
    lat: 37.4268,
    lng: -122.1692,
    secrets: ['Engraved initials ML inside lid', 'Tiny scratch on back hinge'],
    reporterId: 'usr_demo_student',
    reporterName: 'Maya Lin',
  },
  {
    id: 'item_found_airpods',
    caseNumber: 'CASE-2026-0044',
    type: 'found',
    title: 'White Wireless Earbuds Case',
    category: 'earphones',
    description: 'Found white Apple earbuds case on a booth seat at the Central Canteen.',
    colors: ['white'],
    brand: 'Apple',
    eventTime: hoursAgo(10),
    locationName: 'Central Canteen',
    lat: 37.4269,
    lng: -122.1691,
    currentHolder: 'security_desk',
    hiddenDetail: 'Engraved initials ML under the top lid',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
  },
  {
    id: 'item_lost_wallet',
    caseNumber: 'CASE-2026-0045',
    type: 'lost',
    title: 'Brown Leather Bifold Wallet',
    category: 'wallet',
    description: 'Slim brown leather wallet lost somewhere between Block A and Main Library.',
    colors: ['brown'],
    brand: 'Fossil',
    eventTime: hoursAgo(20),
    locationName: 'Block A (Engineering)',
    lat: 37.4288,
    lng: -122.1721,
    secrets: ['Metro transit pass inside front slot', 'Photo of golden retriever inside'],
    reporterId: 'usr_student_2',
    reporterName: 'Jordan Patel',
  },
  {
    id: 'item_found_wallet',
    caseNumber: 'CASE-2026-0046',
    type: 'found',
    title: 'Tan Leather Wallet',
    category: 'wallet',
    description: 'Picked up a brown leather wallet on the walkway outside Block A.',
    colors: ['brown'],
    brand: 'Fossil',
    eventTime: hoursAgo(18),
    locationName: 'Block A (Engineering)',
    lat: 37.4287,
    lng: -122.1720,
    currentHolder: 'security_desk',
    hiddenDetail: 'Contains a metro transit card and a dog photo',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
  },
  {
    id: 'item_found_keys_1',
    caseNumber: 'CASE-2026-0047',
    type: 'found',
    title: 'Silver Keyring with 3 Keys',
    category: 'keys',
    description: 'Set of 3 brass & silver dorm keys with a small blue carabiner.',
    colors: ['silver', 'blue'],
    brand: '',
    eventTime: hoursAgo(28),
    locationName: 'Sports Complex',
    lat: 37.4254,
    lng: -122.1712,
    currentHolder: 'security_desk',
    hiddenDetail: 'Has a tiny brass tag stamped 404B',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
  },
  {
    id: 'item_lost_keys_1',
    caseNumber: 'CASE-2026-0048',
    type: 'lost',
    title: 'Dorm Keys on Blue Carabiner',
    category: 'keys',
    description: 'Lost my room keys after intramural basketball at the Sports Complex.',
    colors: ['silver', 'blue'],
    brand: '',
    eventTime: hoursAgo(30),
    locationName: 'Sports Complex',
    lat: 37.4255,
    lng: -122.1713,
    secrets: ['Brass tag stamped 404B', '3 keys total'],
    reporterId: 'usr_student_3',
    reporterName: 'Elena Brooks',
  },
  {
    id: 'item_found_laptop',
    caseNumber: 'CASE-2026-0049',
    type: 'found',
    title: 'Silver MacBook Air 13-inch',
    category: 'laptop',
    description: 'Left plugged in at Lecture Hall 102 in Block B.',
    colors: ['silver'],
    brand: 'Apple',
    eventTime: hoursAgo(8),
    locationName: 'Block B (Sciences)',
    lat: 37.4279,
    lng: -122.1731,
    currentHolder: 'security_desk',
    hiddenDetail: 'Black matte dbrand skin on bottom and a Python sticker near hinge',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
  },
  {
    id: 'item_found_bag',
    caseNumber: 'CASE-2026-0050',
    type: 'found',
    title: 'Black Canvas Backpack',
    category: 'bag',
    description: 'Black backpack found on a bench outside Student Union Lobby.',
    colors: ['black'],
    brand: 'Herschel',
    eventTime: hoursAgo(15),
    locationName: 'Student Union Lobby',
    lat: 37.4273,
    lng: -122.1678,
    currentHolder: 'finder',
    hiddenDetail: 'Contains a red spiral notebook and TI-84 calculator',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
  },
  {
    id: 'item_lost_bag',
    caseNumber: 'CASE-2026-0051',
    type: 'lost',
    title: 'Black Herschel Rucksack',
    category: 'bag',
    description: 'Left my black backpack near Student Union seating area.',
    colors: ['black'],
    brand: 'Herschel',
    eventTime: hoursAgo(16),
    locationName: 'Student Union Lobby',
    lat: 37.4273,
    lng: -122.1679,
    secrets: ['Red spiral notebook inside', 'TI-84 graphing calculator in front pouch'],
    reporterId: 'usr_student_2',
    reporterName: 'Jordan Patel',
  },
  {
    id: 'item_found_id',
    caseNumber: 'CASE-2026-0052',
    type: 'found',
    title: 'Student ID Card (Engineering)',
    category: 'ID card',
    description: 'Found a campus ID badge near the Main Auditorium stairs.',
    colors: ['white', 'blue'],
    brand: 'CampusID',
    eventTime: hoursAgo(5),
    locationName: 'Main Auditorium',
    lat: 37.4293,
    lng: -122.1688,
    currentHolder: 'security_desk',
    hiddenDetail: 'Last 4 digits of ID are 8834',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
  },
  {
    id: 'item_found_book',
    caseNumber: 'CASE-2026-0053',
    type: 'found',
    title: 'Introduction to Algorithms Textbook',
    category: 'book',
    description: 'Hardcover CS textbook left on desk 14 in Main Library.',
    colors: ['green', 'white'],
    brand: 'MIT Press',
    eventTime: hoursAgo(22),
    locationName: 'Main Library',
    lat: 37.4281,
    lng: -122.1706,
    currentHolder: 'library_counter',
    hiddenDetail: 'Sticky note on page 214 with graph theory notes',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
  },
  {
    id: 'item_found_phone',
    caseNumber: 'CASE-2026-0054',
    type: 'found',
    title: 'Black Smartphone in Clear Case',
    category: 'phone',
    description: 'Found a black phone on the charging table in Central Canteen.',
    colors: ['black'],
    brand: 'Samsung',
    eventTime: hoursAgo(3),
    locationName: 'Central Canteen',
    lat: 37.4267,
    lng: -122.1693,
    currentHolder: 'security_desk',
    hiddenDetail: 'Lockscreen wallpaper is a mountain sunset',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
  },
  {
    id: 'item_lost_phone',
    caseNumber: 'CASE-2026-0055',
    type: 'lost',
    title: 'Black Galaxy Phone',
    category: 'phone',
    description: 'Left my Samsung phone in a clear case at the canteen.',
    colors: ['black'],
    brand: 'Samsung',
    eventTime: hoursAgo(4),
    locationName: 'Central Canteen',
    lat: 37.4268,
    lng: -122.1692,
    secrets: ['Mountain sunset lockscreen wallpaper', 'Crack on top left screen protector'],
    reporterId: 'usr_student_3',
    reporterName: 'Elena Brooks',
  },
  {
    id: 'item_found_bottle_red',
    caseNumber: 'CASE-2026-0056',
    type: 'found',
    title: 'Red Yeti Water Tumbler',
    category: 'bottle',
    description: 'Crimson insulated tumbler found in Block A Lab 3.',
    colors: ['red'],
    brand: 'Yeti',
    eventTime: hoursAgo(36),
    locationName: 'Block A (Engineering)',
    lat: 37.4289,
    lng: -122.1722,
    currentHolder: 'finder',
    hiddenDetail: 'Small robotics club sticker on side',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
  },
  {
    id: 'item_lost_glasses',
    caseNumber: 'CASE-2026-0057',
    type: 'lost',
    title: 'Tortoiseshell Reading Glasses',
    category: 'other',
    description: 'Brown frame glasses in a hard black case left in Auditorium.',
    colors: ['brown', 'black'],
    brand: 'Ray-Ban',
    eventTime: hoursAgo(14),
    locationName: 'Main Auditorium',
    lat: 37.4293,
    lng: -122.1689,
    secrets: ['Microfiber cloth with optometrist logo inside'],
    reporterId: 'usr_student_2',
    reporterName: 'Jordan Patel',
  },
  {
    id: 'item_found_charger',
    caseNumber: 'CASE-2026-0058',
    type: 'found',
    title: '65W USB-C Laptop Charger',
    category: 'other',
    description: 'White power brick with braided cable found in Block B.',
    colors: ['white'],
    brand: 'Anker',
    eventTime: hoursAgo(19),
    locationName: 'Block B (Sciences)',
    lat: 37.4278,
    lng: -122.1730,
    currentHolder: 'finder',
    hiddenDetail: 'Piece of yellow tape wrapped near USB-C plug',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
  },
  {
    id: 'item_found_earphones_black',
    caseNumber: 'CASE-2026-0059',
    type: 'found',
    title: 'Black Sony Over-Ear Headphones',
    category: 'earphones',
    description: 'Noise-canceling black headphones left on library quiet pod chair.',
    colors: ['black'],
    brand: 'Sony',
    eventTime: hoursAgo(26),
    locationName: 'Main Library',
    lat: 37.4283,
    lng: -122.1706,
    currentHolder: 'library_counter',
    hiddenDetail: 'Slight scuff on left earcup',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
  },
  {
    id: 'item_lost_book_calc',
    caseNumber: 'CASE-2026-0060',
    type: 'lost',
    title: 'Calculus Early Transcendentals Book',
    category: 'book',
    description: 'Thick blue-cover math textbook left in Block A.',
    colors: ['blue'],
    brand: 'Stewart',
    eventTime: hoursAgo(40),
    locationName: 'Block A (Engineering)',
    lat: 37.4288,
    lng: -122.1720,
    secrets: ['Name written inside front cover in green ink'],
    reporterId: 'usr_student_3',
    reporterName: 'Elena Brooks',
  },
  // Returned items so Impact & Stats have realistic recovery metrics!
  {
    id: 'item_returned_1',
    caseNumber: 'CASE-2026-0031',
    type: 'found',
    title: 'Green Stanley Thermos',
    category: 'bottle',
    description: 'Olive green thermos returned to owner at Library Desk.',
    colors: ['green'],
    brand: 'Stanley',
    eventTime: hoursAgo(96),
    locationName: 'Main Library',
    lat: 37.4282,
    lng: -122.1705,
    currentHolder: 'library_counter',
    hiddenDetail: 'Mountain sticker on lid',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
    status: 'returned',
  },
  {
    id: 'item_returned_2',
    caseNumber: 'CASE-2026-0032',
    type: 'lost',
    title: 'Olive Stanley Flask',
    category: 'bottle',
    description: 'Green thermos lost in Main Library.',
    colors: ['green'],
    brand: 'Stanley',
    eventTime: hoursAgo(98),
    locationName: 'Main Library',
    lat: 37.4282,
    lng: -122.1705,
    secrets: ['Mountain sticker on lid'],
    reporterId: 'usr_student_2',
    reporterName: 'Jordan Patel',
    status: 'returned',
  },
  {
    id: 'item_returned_3',
    caseNumber: 'CASE-2026-0033',
    type: 'found',
    title: 'Silver Keychain with Tile Tracker',
    category: 'keys',
    description: 'Returned via Security Desk handoff.',
    colors: ['silver'],
    brand: 'Tile',
    eventTime: hoursAgo(72),
    locationName: 'Student Union Lobby',
    lat: 37.4273,
    lng: -122.1678,
    currentHolder: 'security_desk',
    hiddenDetail: 'Black Tile Mate attached',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
    status: 'returned',
  },
  {
    id: 'item_returned_4',
    caseNumber: 'CASE-2026-0034',
    type: 'found',
    title: 'Purple Umbrella & Tote',
    category: 'bag',
    description: 'Returned to owner at Central Canteen.',
    colors: ['purple'],
    brand: 'Baggu',
    eventTime: hoursAgo(60),
    locationName: 'Central Canteen',
    lat: 37.4268,
    lng: -122.1692,
    currentHolder: 'finder',
    hiddenDetail: 'Cat pin on strap',
    reporterId: 'usr_demo_finder',
    reporterName: 'Alex Rivera',
    status: 'returned',
  },
  {
    id: 'item_returned_5',
    caseNumber: 'CASE-2026-0035',
    type: 'found',
    title: 'Gold Casio Watch',
    category: 'other',
    description: 'Digital watch left in Sports Complex locker area, returned.',
    colors: ['gold'],
    brand: 'Casio',
    eventTime: hoursAgo(120),
    locationName: 'Sports Complex',
    lat: 37.4254,
    lng: -122.1712,
    currentHolder: 'security_desk',
    hiddenDetail: 'Scratched clasp',
    reporterId: 'usr_finder_2',
    reporterName: 'Sam Chen',
    status: 'returned',
  },
];

export function seedDatabase(force = false): { seeded: boolean; count: number } {
  const db = getDb();
  const existing = db.prepare('SELECT COUNT(*) as c FROM items').get() as { c: number };
  if (existing.c > 0 && !force) {
    return { seeded: false, count: existing.c };
  }

  if (force) {
    db.exec(`
      DELETE FROM messages;
      DELETE FROM notifications;
      DELETE FROM claims;
      DELETE FROM matches;
      DELETE FROM items;
      DELETE FROM users;
    `);
  }

  const demoHash = bcrypt.hashSync('DemoPass123!', 10);
  const demoUsers = [
    { id: 'usr_demo_student', name: 'Maya Lin', email: 'student@demo.com', campusId: 'STU-2026-104', role: 'student' },
    { id: 'usr_demo_finder', name: 'Alex Rivera', email: 'finder@demo.com', campusId: 'STU-2026-289', role: 'finder' },
    { id: 'usr_demo_admin', name: 'Officer Vance', email: 'admin@demo.com', campusId: 'SEC-001', role: 'admin' },
    { id: 'usr_student_2', name: 'Jordan Patel', email: 'jordan.p@campus.edu', campusId: 'STU-2026-312', role: 'student' },
    { id: 'usr_student_3', name: 'Elena Brooks', email: 'elena.b@campus.edu', campusId: 'STU-2026-419', role: 'student' },
    { id: 'usr_finder_2', name: 'Sam Chen', email: 'sam.c@campus.edu', campusId: 'STU-2026-508', role: 'finder' },
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, campus_id, role, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const u of demoUsers) {
    insertUser.run(u.id, u.name, u.email, demoHash, u.campusId, u.role, hoursAgo(150));
  }

  const insertItem = db.prepare(`
    INSERT OR REPLACE INTO items (
      id, case_number, type, title, category, description, colors_json, brand,
      photo_data, image_hash, color_hist_json, event_time, location_name, lat, lng,
      contact_method, current_holder, secret_details_enc, hidden_detail_enc,
      status, reporter_id, reporter_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const item of SEED_ITEMS) {
    const thumb = generateSvgThumbnail(item.category, item.colors[0] || 'blue');
    insertItem.run(
      item.id,
      item.caseNumber,
      item.type,
      item.title,
      item.category,
      item.description,
      JSON.stringify(item.colors),
      item.brand,
      thumb.dataUrl,
      thumb.imageHash,
      JSON.stringify(thumb.colorHist),
      item.eventTime,
      item.locationName,
      item.lat,
      item.lng,
      'in-app',
      item.currentHolder || '',
      item.secrets ? encryptSecret(JSON.stringify(item.secrets)) : '',
      item.hiddenDetail ? encryptSecret(item.hiddenDetail) : '',
      item.status || 'reported',
      item.reporterId,
      item.reporterName,
      item.eventTime
    );
  }

  // Run matching engine for all active items so matches & notifications populate immediately
  for (const item of SEED_ITEMS) {
    if (item.status !== 'returned') {
      runMatchingForItem(item.id);
    }
  }

  return { seeded: true, count: SEED_ITEMS.length };
}

import { fileURLToPath } from 'node:url';
// Allow running directly via `npm run seed`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const res = seedDatabase(true);
  console.log(`Seeded FindIt database: ${res.count} items created with precomputed matches.`);
}
