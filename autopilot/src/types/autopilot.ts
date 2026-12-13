export type UserSegment = 'hostel_mess' | 'hostel_no_mess' | 'day_scholar';

export type DietaryPref = 'veg' | 'veg_egg' | 'non_veg';

export type MessDishRating = 'like' | 'neutral' | 'skip';

export interface UserProfile {
  id: string;
  name: string;
  segment: UserSegment;
  monthlyBudget: number;
  spentThisMonth: number;
  currentDayOfMonth: number;
  totalDaysInMonth: number;
  dietaryPref: DietaryPref;
  preferredCuisines: string[];
  campusDropPoint: string;
  onboarded: boolean;
}

export interface PersonaPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  profile: UserProfile;
}

export interface MessMeal {
  id: string;
  day: string;
  dayIndex: number; // 0 = Mon .. 6 = Sun
  mealType: 'Breakfast' | 'Lunch' | 'Dinner';
  timeLabel: string;
  dishes: string[];
}

export interface ScoredMeal extends MessMeal {
  skipProbability: number; // 0-100
  skipLabel: 'Low' | 'Medium' | 'High';
  explanation: string;
  recommendedSlotId: string;
}

/**
 * PILOT LOGIC (SIMULATED):
 * Swiggy MCP has no native campus batching or shared drop slots.
 * These fields represent simulated hostel drop consolidation.
 */
export interface BatchSlot {
  id: string;
  label: string;
  mealWindow: 'Lunch' | 'Dinner';
  cutoffTime: string;
  dropPoint: string;
  joinedStudents: number;
  maxStudents: number;
  soloDeliveryFee: number;
  batchedDeliveryFee: number;
  savings: number;
  isSimulatedPilot: true;
}

export interface FoodItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  category: string;
  cuisine: string;
  price: number;
  description: string;
  imageUrl: string;
  veg: boolean;
  hasEgg?: boolean;
  rating: number;
  deliveryMinutes: number;
  isCombo?: boolean;
}

export interface RestaurantOption {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;
  deliveryMinutes: number;
  costForOne: number;
  imageUrl: string;
  vegOnly: boolean;
  offerTag?: string;
  items: FoodItem[];
}

export interface InstamartItem {
  id: string;
  name: string;
  category: string;
  price: number;
  mrp: number;
  unit: string;
  imageUrl: string;
  veg: boolean;
  comboTip: string;
}

export interface DineoutSlot {
  time: string;
  discountText: string;
  available: boolean;
}

export interface DineoutRestaurant {
  id: string;
  name: string;
  cuisine: string;
  area: string;
  rating: number;
  avgCostForTwo: number;
  imageUrl: string;
  slots: DineoutSlot[];
}

export type OrderTrackingState =
  | 'scheduled'
  | 'confirmed'
  | 'preparing'
  | 'batched_out_for_delivery'
  | 'delivered';

export interface OrderLineItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  sourceType: 'food' | 'instamart';
}

export interface TrackedOrder {
  id: string;
  source: 'mock' | 'mcp';
  restaurantName: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  deliverySaved: number;
  total: number;
  batchSlot?: BatchSlot;
  dropPoint: string;
  paymentMode: 'COD' | 'TEST_MODE';
  status: OrderTrackingState;
  etaText: string;
  createdAt: string;
  updatedAt: string;
}

export interface SquadMemberVote {
  id: string;
  name: string;
  voted: boolean;
  cuisine: string;
  maxBudgetPerPerson: number;
  datePref: string;
}

export interface SquadBooking {
  bookingId: string;
  confirmationCode: string;
  restaurantId: string;
  restaurantName: string;
  area: string;
  slotTime: string;
  date: string;
  partySize: number;
  estimatedTotalBill: number;
  perPersonSplit: number;
  discountText: string;
  source: 'mock' | 'mcp';
}

export interface SquadPoll {
  id: string;
  title: string;
  shareCode: string;
  targetDate: string;
  members: SquadMemberVote[];
  selectedRestaurantId?: string;
  booking?: SquadBooking;
}

export interface AgentToolLog {
  id: string;
  timestamp: string;
  toolName: string;
  source: 'mock' | 'mcp' | 'agent' | 'pilot';
  input: Record<string, unknown>;
  outputSummary: string;
  durationMs: number;
  status: 'ok' | 'blocked' | 'fallback';
}

export interface ImpactAssumptions {
  totalHostelStudents: number;
  ordersPerStudentMonth: number;
  skipperSharePct: number;
  avgOrderValue: number;
  avgBatchSize: number;
  soloDeliveryCost: number;
  batchedDeliveryCost: number;
}

export interface AppState {
  activePersonaId: string;
  profile: UserProfile;
  messMenu: MessMeal[];
  dishRatings: Record<string, MessDishRating>;
  orders: TrackedOrder[];
  squadPoll: SquadPoll;
  agentLogs: AgentToolLog[];
  impactAssumptions: ImpactAssumptions;
}
