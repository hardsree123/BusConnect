
import { BusLayout, TripStatus } from './types';

export const getSeatLabel = (row: number, col: number, aisles: number[], deck?: 'lower' | 'upper') => {
  // Count how many aisles are before this column to determine the letter
  // e.g. Col 0 (Seat), Col 1 (Seat), Col 2 (Aisle), Col 3 (Seat)
  // Col 0 -> A, Col 1 -> B, Col 3 -> C
  const aisleCount = aisles.filter(a => a < col).length;
  const seatChar = String.fromCharCode(65 + (col - aisleCount));
  
  const prefix = deck ? (deck === 'lower' ? 'L' : 'U') : '';
  return `${prefix}${row + 1}${seatChar}`;
};

export const getBusCapacity = (layout: BusLayout): number => {
  if (layout.decks) {
    const lower = layout.decks.lower;
    const upper = layout.decks.upper;
    const lowerSeats = lower.rows * (lower.cols - lower.aisles.length);
    const upperSeats = upper.rows * (upper.cols - upper.aisles.length);
    return lowerSeats + upperSeats;
  }
  return layout.rows * (layout.cols - layout.aisles.length);
};

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
];

export const SEATING_TEMPLATES: BusLayout[] = [
  {
    id: 'layout-seater-2x2',
    name: 'Standard Seater (2+2)',
    type: 'seater',
    rows: 12,
    cols: 5,
    aisles: [2], // 2 seats, aisle, 2 seats
    seatPattern: '2x2',
    label: 'Standard (2+2)'
  },
  {
    id: 'layout-semi-sleeper-2x2',
    name: 'Semi-Sleeper (2+2)',
    type: 'seater',
    rows: 10, // Slightly more legroom implies fewer rows often
    cols: 5,
    aisles: [2], // 2 seats, aisle, 2 seats
    seatPattern: '2x2',
    label: 'Semi-Sleeper (2+2)'
  },
  {
    id: 'layout-sleeper-2x1',
    name: 'Sleeper (1+2)',
    type: 'sleeper',
    rows: 0, // Metadata placeholder
    cols: 0, // Metadata placeholder
    aisles: [], // Metadata placeholder
    seatPattern: '1x2', // Per deck
    label: 'Sleeper (1+2)',
    decks: {
      lower: {
        rows: 6,
        cols: 4, // 1 seat (Left), Aisle, 2 seats (Right) = 4 cols total
        aisles: [1] // Col 0 is Seat, Col 1 is Aisle
      },
      upper: {
        rows: 6,
        cols: 4,
        aisles: [1]
      }
    }
  }
];

export const STANDARD_LAYOUT = SEATING_TEMPLATES[0];
export const SLEEPER_LAYOUT = SEATING_TEMPLATES[2];

export const AMENITIES_LIST = [
  'WiFi', 'AC', 'Charging Point', 'Water Bottle', 'Blanket', 'Reading Light', 'Snacks', 'TV', 'SOS Switch'
];

export const INITIAL_BUSES = [
  {
    id: 'b1',
    name: 'Royal Cruiser',
    plateNumber: 'KA-01-AB-1234',
    layout: STANDARD_LAYOUT,
    amenities: ['WiFi', 'AC', 'Charging Point']
  },
  {
    id: 'b2',
    name: 'Night Rider',
    plateNumber: 'MH-02-XY-9999',
    layout: SLEEPER_LAYOUT,
    amenities: ['Blanket', 'Water Bottle', 'AC', 'Reading Light']
  }
];

export const INITIAL_ROUTES = [
  {
    id: 'r1',
    origin: 'San Francisco',
    destination: 'Los Angeles',
    description: 'A scenic coastal journey along Highway 1, featuring breathtaking ocean views and rolling hills.',
    estimatedDuration: '6h 30m'
  },
  {
    id: 'r2',
    origin: 'New York',
    destination: 'Boston',
    description: 'Direct express route through the heart of New England, perfect for business travelers.',
    estimatedDuration: '4h 15m'
  }
];

export const INITIAL_TRIPS = [
  {
    id: 't1',
    name: 'Coastal Morning Express',
    routeId: 'r1',
    busId: 'b1',
    date: new Date().toISOString().split('T')[0], // Today
    departureTime: '08:00',
    price: 45,
    driverContact: '+1 (555) 012-3456',
    bookedSeatIds: ['1-0', '1-1'], // Pre-booked mock seats
    bookings: [], // Mock data doesn't have detailed bookings initially for simplicity, or we could add mock ones
    status: TripStatus.SCHEDULED
  },
  {
    id: 't2',
    name: 'Night Owl Sleeper',
    routeId: 'r2',
    busId: 'b2',
    date: new Date().toISOString().split('T')[0], // Today
    departureTime: '22:00',
    price: 85,
    driverContact: '+1 (555) 098-7654',
    bookedSeatIds: ['L-1-0'],
    bookings: [],
    status: TripStatus.SCHEDULED
  }
];
