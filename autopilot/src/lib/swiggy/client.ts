import {
  BatchSlot,
  DietaryPref,
  DineoutRestaurant,
  FoodItem,
  InstamartItem,
  OrderLineItem,
  OrderTrackingState,
  RestaurantOption,
  TrackedOrder,
} from '@/types/autopilot';

export interface SearchRestaurantsQuery {
  cuisine?: string;
  maxPrice?: number;
  dietary?: DietaryPref;
  mealType?: string;
}

export interface SearchInstamartQuery {
  term?: string;
  maxPrice?: number;
  dietary?: DietaryPref;
}

export interface PlaceOrderInput {
  restaurantId: string;
  restaurantName: string;
  items: OrderLineItem[];
  batchSlot?: BatchSlot;
  dropPoint: string;
  paymentMode: 'COD' | 'TEST_MODE';
}

export interface SearchDineoutQuery {
  cuisine?: string;
  maxBudgetPerPerson?: number;
  partySize: number;
  date?: string;
}

export interface BookDineoutInput {
  restaurantId: string;
  restaurantName: string;
  slotTime: string;
  date: string;
  partySize: number;
}

export interface BookDineoutResult {
  bookingId: string;
  confirmationCode: string;
  status: 'confirmed';
  restaurantId: string;
  restaurantName: string;
  slotTime: string;
  date: string;
  partySize: number;
  source: 'mock' | 'mcp';
}

/**
 * SwiggyClient abstracts Swiggy Food, Instamart, and Dineout operations.
 * Switched via USE_MOCK=true|false (default true -> MockSwiggyClient).
 */
export interface SwiggyClient {
  getMode(): 'mock' | 'mcp';
  searchRestaurants(query: SearchRestaurantsQuery): Promise<RestaurantOption[]>;
  getMenu(restaurantId: string): Promise<FoodItem[]>;
  searchInstamart(query: SearchInstamartQuery): Promise<InstamartItem[]>;
  placeOrder(input: PlaceOrderInput): Promise<TrackedOrder>;
  getOrderStatus(orderId: string, createdAtIso?: string): Promise<OrderTrackingState>;
  searchDineout(query: SearchDineoutQuery): Promise<DineoutRestaurant[]>;
  bookDineoutSlot(input: BookDineoutInput): Promise<BookDineoutResult>;
}
