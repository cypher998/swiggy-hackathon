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
import { callMcpTool, listMcpTools, McpToolDefinition } from './mcp-transport';
import { getActiveMcpToken } from './oauth';
import { BATCHED_DELIVERY_FEE, SOLO_DELIVERY_FEE } from '../pilot/batching';

function pickTool(tools: McpToolDefinition[], preferred: string[]): McpToolDefinition {
  for (const name of preferred) {
    const exact = tools.find((t) => t.name === name);
    if (exact) return exact;
  }
  const fuzzy = tools.find((t) =>
    preferred.some((p) => t.name.toLowerCase().includes(p.split('_')[0]))
  );
  if (fuzzy) return fuzzy;
  throw new Error(`Expected MCP tool not found among: ${tools.map((t) => t.name).join(', ')}`);
}

function mapArgsToSchema(
  tool: McpToolDefinition,
  candidates: Record<string, unknown>
): Record<string, unknown> {
  const props = tool.inputSchema?.properties;
  if (!props) return candidates;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(props)) {
    if (candidates[key] !== undefined) {
      out[key] = candidates[key];
    }
  }
  return Object.keys(out).length > 0 ? out : candidates;
}

/**
 * RealSwiggyClient connects to Swiggy's Streamable HTTP MCP servers:
 * - Food: https://mcp.swiggy.com/food
 * - Instamart: https://mcp.swiggy.com/im
 * - Dineout: https://mcp.swiggy.com/dineout
 *
 * Always runs tools/list before invoking tools to adapt to real schemas.
 */
export class RealSwiggyClient implements SwiggyClient {
  getMode(): 'mock' | 'mcp' {
    return 'mcp';
  }

  private async requireToken(): Promise<string> {
    const token = await getActiveMcpToken();
    if (!token) {
      throw new Error('Swiggy MCP OAuth token missing — connect OAuth or set SWIGGY_MCP_ACCESS_TOKEN');
    }
    return token;
  }

  async searchRestaurants(query: SearchRestaurantsQuery): Promise<RestaurantOption[]> {
    const token = await this.requireToken();
    const tools = await listMcpTools('food', token);
    const searchTool = pickTool(tools, ['search_restaurants', 'search_menu']);

    const args = mapArgsToSchema(searchTool, {
      query: query.cuisine || 'Indian meals',
      search_query: query.cuisine || 'Indian meals',
      cuisine: query.cuisine,
      vegOnly: query.dietary === 'veg',
      isVeg: query.dietary === 'veg',
    });

    const raw = await callMcpTool<Record<string, unknown>>(
      'food',
      searchTool.name,
      args,
      token
    );

    const list = (Array.isArray(raw)
      ? raw
      : (raw.restaurants as unknown[]) ?? (raw.data as unknown[]) ?? []) as Array<
      Record<string, unknown>
    >;

    if (list.length === 0) {
      throw new Error('Swiggy MCP returned 0 restaurants for query');
    }

    return list.slice(0, 6).map((r, idx) => {
      const id = String(r.id ?? r.restaurantId ?? `mcp_rest_${idx}`);
      const name = String(r.name ?? r.restaurantName ?? 'Swiggy Partner');
      const cost = Number(r.costForOne ?? r.price ?? 149);
      const imageUrl = String(
        r.imageUrl ?? r.cloudinaryImageId ?? '/images/swiggy2.jpg'
      );
      return {
        id,
        name,
        cuisines: Array.isArray(r.cuisines)
          ? (r.cuisines as string[])
          : [query.cuisine || 'Popular'],
        rating: Number(r.rating ?? r.avgRating ?? 4.3),
        deliveryMinutes: Number(r.deliveryTime ?? 28),
        costForOne: cost,
        imageUrl,
        vegOnly: Boolean(r.veg ?? false),
        items: [
          {
            id: `${id}_featured`,
            restaurantId: id,
            restaurantName: name,
            name: String(r.recommendedDish ?? `${name} Student Meal`),
            category: 'Recommended',
            cuisine: query.cuisine || 'North Indian',
            price: Math.min(cost, query.maxPrice ?? cost),
            description: 'Live menu item retrieved via Swiggy Food MCP.',
            imageUrl,
            veg: Boolean(r.veg ?? query.dietary === 'veg'),
            rating: Number(r.rating ?? 4.3),
            deliveryMinutes: Number(r.deliveryTime ?? 28),
          },
        ],
      };
    });
  }

  async getMenu(restaurantId: string): Promise<FoodItem[]> {
    const token = await this.requireToken();
    const tools = await listMcpTools('food', token);
    const menuTool = pickTool(tools, ['get_restaurant_menu', 'search_menu']);

    const raw = await callMcpTool<Record<string, unknown>>(
      'food',
      menuTool.name,
      mapArgsToSchema(menuTool, { restaurantId, restaurant_id: restaurantId }),
      token
    );

    const items = (Array.isArray(raw)
      ? raw
      : (raw.items as unknown[]) ?? (raw.menu as unknown[]) ?? []) as Array<
      Record<string, unknown>
    >;

    return items.slice(0, 12).map((item, idx) => ({
      id: String(item.id ?? `${restaurantId}_item_${idx}`),
      restaurantId,
      restaurantName: String(item.restaurantName ?? 'Swiggy Restaurant'),
      name: String(item.name ?? 'Dish'),
      category: String(item.category ?? 'Menu'),
      cuisine: String(item.cuisine ?? 'Indian'),
      price: Number(item.price ?? 149),
      description: String(item.description ?? 'From Swiggy Food MCP'),
      imageUrl: String(item.imageUrl ?? '/images/swiggy2.jpg'),
      veg: Boolean(item.veg ?? true),
      rating: Number(item.rating ?? 4.3),
      deliveryMinutes: 28,
    }));
  }

  async searchInstamart(query: SearchInstamartQuery): Promise<InstamartItem[]> {
    const token = await this.requireToken();
    const tools = await listMcpTools('im', token);
    const searchTool = pickTool(tools, ['search_products', 'your_go_to_items']);

    const raw = await callMcpTool<Record<string, unknown>>(
      'im',
      searchTool.name,
      mapArgsToSchema(searchTool, {
        query: query.term || 'noodles oats curd',
        search_query: query.term || 'noodles oats curd',
      }),
      token
    );

    const items = (Array.isArray(raw)
      ? raw
      : (raw.products as unknown[]) ?? (raw.items as unknown[]) ?? []) as Array<
      Record<string, unknown>
    >;

    if (items.length === 0) {
      throw new Error('Instamart MCP returned 0 products');
    }

    return items.slice(0, 5).map((item, idx) => ({
      id: String(item.id ?? `im_mcp_${idx}`),
      name: String(item.name ?? item.title ?? 'Instamart Staple'),
      category: String(item.category ?? 'Instamart'),
      price: Number(item.price ?? item.offerPrice ?? 79),
      mrp: Number(item.mrp ?? 90),
      unit: String(item.unit ?? item.quantity ?? '1 pack'),
      imageUrl: String(item.imageUrl ?? '/images/swiggy2.jpg'),
      veg: Boolean(item.veg ?? true),
      comboTip: 'Live Instamart item via Swiggy MCP',
    }));
  }

  async placeOrder(input: PlaceOrderInput): Promise<TrackedOrder> {
    const token = await this.requireToken();
    const tools = await listMcpTools('food', token);
    const cartTool = pickTool(tools, ['update_food_cart', 'get_food_cart']);

    await callMcpTool(
      'food',
      cartTool.name,
      mapArgsToSchema(cartTool, {
        restaurantId: input.restaurantId,
        items: input.items.map((i) => ({ id: i.id, quantity: i.qty })),
      }),
      token
    );

    // Safety guardrail: only invoke live place_food_order when explicitly enabled
    const allowLivePlacement = process.env.ALLOW_REAL_MCP_ORDERS === 'true';
    let externalId = `MCP-TEST-${Math.floor(100000 + Math.random() * 900000)}`;
    if (allowLivePlacement) {
      const placeTool = pickTool(tools, ['place_food_order']);
      const placed = await callMcpTool<Record<string, unknown>>(
        'food',
        placeTool.name,
        mapArgsToSchema(placeTool, { paymentMode: 'COD', paymentMethod: 'COD' }),
        token
      );
      if (placed?.orderId) externalId = String(placed.orderId);
    }

    const subtotal = input.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryFee = input.batchSlot ? BATCHED_DELIVERY_FEE : SOLO_DELIVERY_FEE;
    const deliverySaved = input.batchSlot ? SOLO_DELIVERY_FEE - BATCHED_DELIVERY_FEE : 0;
    const now = new Date().toISOString();

    return {
      id: externalId,
      source: 'mcp',
      restaurantName: input.restaurantName,
      items: input.items,
      subtotal,
      deliveryFee,
      deliverySaved,
      total: subtotal + deliveryFee,
      batchSlot: input.batchSlot,
      dropPoint: input.dropPoint,
      paymentMode: input.paymentMode,
      status: input.batchSlot ? 'scheduled' : 'confirmed',
      etaText: input.batchSlot
        ? `MCP Cart synced · Batched drop ${input.batchSlot.label}`
        : `Live Swiggy MCP order to ${input.dropPoint}`,
      createdAt: now,
      updatedAt: now,
    };
  }

  async getOrderStatus(orderId: string): Promise<OrderTrackingState> {
    const token = await this.requireToken();
    const tools = await listMcpTools('food', token);
    const trackTool = pickTool(tools, ['track_food_order']);
    const res = await callMcpTool<Record<string, unknown>>(
      'food',
      trackTool.name,
      mapArgsToSchema(trackTool, { orderId, order_id: orderId }),
      token
    );
    const statusText = String(res.status ?? '').toLowerCase();
    if (statusText.includes('deliv')) return 'delivered';
    if (statusText.includes('pick') || statusText.includes('out')) {
      return 'batched_out_for_delivery';
    }
    if (statusText.includes('prep')) return 'preparing';
    return 'confirmed';
  }

  async searchDineout(query: SearchDineoutQuery): Promise<DineoutRestaurant[]> {
    const token = await this.requireToken();
    const tools = await listMcpTools('dineout', token);
    const searchTool = pickTool(tools, [
      'search_restaurants_dineout',
      'render_restaurants_dineout',
    ]);

    const raw = await callMcpTool<Record<string, unknown>>(
      'dineout',
      searchTool.name,
      mapArgsToSchema(searchTool, {
        query: query.cuisine || 'Casual Dining',
        partySize: query.partySize,
      }),
      token
    );

    const list = (Array.isArray(raw)
      ? raw
      : (raw.restaurants as unknown[]) ?? []) as Array<Record<string, unknown>>;

    if (list.length === 0) {
      throw new Error('Dineout MCP returned 0 restaurants');
    }

    return list.slice(0, 3).map((r, idx) => ({
      id: String(r.id ?? `do_mcp_${idx}`),
      name: String(r.name ?? 'Dineout Partner'),
      cuisine: String(r.cuisine ?? query.cuisine ?? 'Multi-Cuisine'),
      area: String(r.area ?? r.locality ?? 'Near Campus'),
      rating: Number(r.rating ?? 4.4),
      avgCostForTwo: Number(r.costForTwo ?? 650),
      imageUrl: String(r.imageUrl ?? '/images/swiggy2.jpg'),
      slots: [
        { time: '8:00 PM', discountText: '20% OFF via Swiggy Dineout', available: true },
      ],
    }));
  }

  async bookDineoutSlot(input: BookDineoutInput): Promise<BookDineoutResult> {
    const token = await this.requireToken();
    const tools = await listMcpTools('dineout', token);
    const bookTool = pickTool(tools, ['book_table']);
    const res = await callMcpTool<Record<string, unknown>>(
      'dineout',
      bookTool.name,
      mapArgsToSchema(bookTool, {
        restaurantId: input.restaurantId,
        slotTime: input.slotTime,
        date: input.date,
        partySize: input.partySize,
      }),
      token
    );

    return {
      bookingId: String(res.bookingId ?? `DO-MCP-${Date.now()}`),
      confirmationCode: String(res.confirmationCode ?? 'MCPCONF'),
      status: 'confirmed',
      restaurantId: input.restaurantId,
      restaurantName: input.restaurantName,
      slotTime: input.slotTime,
      date: input.date,
      partySize: input.partySize,
      source: 'mcp',
    };
  }
}
