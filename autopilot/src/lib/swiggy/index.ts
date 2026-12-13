import {
  DineoutRestaurant,
  FoodItem,
  InstamartItem,
  OrderTrackingState,
  RestaurantOption,
  TrackedOrder,
} from '@/types/autopilot';
import {
  BookDineoutInput,
  BookDineoutResult,
  PlaceOrderInput,
  SearchDineoutQuery,
  SearchInstamartQuery,
  SearchRestaurantsQuery,
  SwiggyClient,
} from './client';
import { MockSwiggyClient } from './mock';
import { RealSwiggyClient } from './real';

const mockClient = new MockSwiggyClient();
const realClient = new RealSwiggyClient();

let lastFallbackReason: string | null = null;

export function isMockMode(): boolean {
  return process.env.USE_MOCK !== 'false';
}

export function getLastMcpFallbackReason(): string | null {
  return lastFallbackReason;
}

/**
 * Wraps RealSwiggyClient with graceful fallback to MockSwiggyClient if OAuth is missing,
 * expired, or the MCP endpoint is unreachable.
 */
class FallbackSwiggyClient implements SwiggyClient {
  getMode(): 'mock' | 'mcp' {
    return 'mcp';
  }

  private async withFallback<T>(fnName: string, realCall: () => Promise<T>, mockCall: () => Promise<T>): Promise<T> {
    try {
      const res = await realCall();
      lastFallbackReason = null;
      return res;
    } catch (err) {
      lastFallbackReason = `${fnName}: ${err instanceof Error ? err.message : 'MCP unavailable'} (fell back to mock)`;
      return mockCall();
    }
  }

  searchRestaurants(query: SearchRestaurantsQuery): Promise<RestaurantOption[]> {
    return this.withFallback(
      'searchRestaurants',
      () => realClient.searchRestaurants(query),
      () => mockClient.searchRestaurants(query)
    );
  }

  getMenu(restaurantId: string): Promise<FoodItem[]> {
    return this.withFallback(
      'getMenu',
      () => realClient.getMenu(restaurantId),
      () => mockClient.getMenu(restaurantId)
    );
  }

  searchInstamart(query: SearchInstamartQuery): Promise<InstamartItem[]> {
    return this.withFallback(
      'searchInstamart',
      () => realClient.searchInstamart(query),
      () => mockClient.searchInstamart(query)
    );
  }

  placeOrder(input: PlaceOrderInput): Promise<TrackedOrder> {
    return this.withFallback(
      'placeOrder',
      () => realClient.placeOrder(input),
      () => mockClient.placeOrder(input)
    );
  }

  getOrderStatus(orderId: string, createdAtIso?: string): Promise<OrderTrackingState> {
    return this.withFallback(
      'getOrderStatus',
      () => realClient.getOrderStatus(orderId),
      () => mockClient.getOrderStatus(orderId, createdAtIso)
    );
  }

  searchDineout(query: SearchDineoutQuery): Promise<DineoutRestaurant[]> {
    return this.withFallback(
      'searchDineout',
      () => realClient.searchDineout(query),
      () => mockClient.searchDineout(query)
    );
  }

  bookDineoutSlot(input: BookDineoutInput): Promise<BookDineoutResult> {
    return this.withFallback(
      'bookDineoutSlot',
      () => realClient.bookDineoutSlot(input),
      () => mockClient.bookDineoutSlot(input)
    );
  }
}

const fallbackClient = new FallbackSwiggyClient();

export function getSwiggyClient(): SwiggyClient {
  return isMockMode() ? mockClient : fallbackClient;
}
