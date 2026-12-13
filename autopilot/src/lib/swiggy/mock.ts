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
import { BATCHED_DELIVERY_FEE, SOLO_DELIVERY_FEE } from '../pilot/batching';

const MOCK_RESTAURANTS: RestaurantOption[] = [
  {
    id: 'rest_bowl_co',
    name: 'The Bowl Company',
    cuisines: ['North Indian', 'Bowls'],
    rating: 4.4,
    deliveryMinutes: 26,
    costForOne: 149,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/artcc2j49vpgn4qi4mzj',
    vegOnly: false,
    offerTag: '₹40 OFF ABOVE ₹149',
    items: [
      {
        id: 'food_rajma_bowl',
        restaurantId: 'rest_bowl_co',
        restaurantName: 'The Bowl Company',
        name: 'Homestyle Rajma Chawal Bowl',
        category: 'Bowls',
        cuisine: 'North Indian',
        price: 139,
        description: 'Slow-cooked rajma with jeera rice, pickled onions & mint chutney.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/artcc2j49vpgn4qi4mzj',
        veg: true,
        rating: 4.5,
        deliveryMinutes: 26,
        isCombo: true,
      },
      {
        id: 'food_egg_curry_bowl',
        restaurantId: 'rest_bowl_co',
        restaurantName: 'The Bowl Company',
        name: 'Dhaba Egg Curry & Rice Bowl',
        category: 'Bowls',
        cuisine: 'North Indian',
        price: 159,
        description: '2 masala-boiled eggs in spicy onion-tomato gravy with steamed rice.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/f6ltzgp7iwmdx6saylwf',
        veg: false,
        hasEgg: true,
        rating: 4.4,
        deliveryMinutes: 26,
      },
      {
        id: 'food_paneer_tikka_bowl',
        restaurantId: 'rest_bowl_co',
        restaurantName: 'The Bowl Company',
        name: 'Paneer Makhani Mini Bowl',
        category: 'Bowls',
        cuisine: 'North Indian',
        price: 169,
        description: 'Charred paneer cubes in rich makhani gravy over jeera rice.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/e7we8fm43sq2mqasdrux',
        veg: true,
        rating: 4.6,
        deliveryMinutes: 25,
      },
    ],
  },
  {
    id: 'rest_madras_tiffin',
    name: 'Madras Tiffin House',
    cuisines: ['South Indian'],
    rating: 4.3,
    deliveryMinutes: 22,
    costForOne: 115,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/fbpdhxhoi3fak1skagum',
    vegOnly: true,
    offerTag: 'BUDGET PICK',
    items: [
      {
        id: 'food_idli_sambhar',
        restaurantId: 'rest_madras_tiffin',
        restaurantName: 'Madras Tiffin House',
        name: 'Idli Sambhar (4 pcs) + Chutney',
        category: 'South Indian',
        cuisine: 'South Indian',
        price: 99,
        description: 'Steamed fluffy idlis served with hot drumstick sambhar & coconut chutney.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/fbpdhxhoi3fak1skagum',
        veg: true,
        rating: 4.3,
        deliveryMinutes: 22,
        isCombo: true,
      },
      {
        id: 'food_masala_dosa',
        restaurantId: 'rest_madras_tiffin',
        restaurantName: 'Madras Tiffin House',
        name: 'Ghee Masala Dosa + Filter Coffee',
        category: 'South Indian',
        cuisine: 'South Indian',
        price: 135,
        description: 'Crisp golden dosa with spiced potato masala.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/fshjsqary6sdz7cqtwcr',
        veg: true,
        rating: 4.5,
        deliveryMinutes: 24,
      },
      {
        id: 'food_uttapam',
        restaurantId: 'rest_madras_tiffin',
        restaurantName: 'Madras Tiffin House',
        name: 'Onion Tomato Uttapam',
        category: 'South Indian',
        cuisine: 'South Indian',
        price: 125,
        description: 'Thick savory pancake topped with onions, tomatoes & green chilies.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/jccii3cczoghwctwdteq',
        veg: true,
        rating: 4.2,
        deliveryMinutes: 24,
      },
    ],
  },
  {
    id: 'rest_campus_rolls',
    name: 'Campus Wraps & Rolls',
    cuisines: ['Rolls', 'North Indian', 'Burgers'],
    rating: 4.2,
    deliveryMinutes: 20,
    costForOne: 120,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/xqdtefnghjsvin6txrf5',
    vegOnly: false,
    offerTag: 'FASTEST TO HOSTEL',
    items: [
      {
        id: 'food_paneer_roll',
        restaurantId: 'rest_campus_rolls',
        restaurantName: 'Campus Wraps & Rolls',
        name: 'Double Paneer Tikka Roll',
        category: 'Rolls',
        cuisine: 'North Indian',
        price: 119,
        description: 'Smoky paneer tikka wrapped in flaky laccha paratha with mint mayo.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/xqdtefnghjsvin6txrf5',
        veg: true,
        rating: 4.3,
        deliveryMinutes: 20,
      },
      {
        id: 'food_double_egg_roll',
        restaurantId: 'rest_campus_rolls',
        restaurantName: 'Campus Wraps & Rolls',
        name: 'Kolkata Double Egg Roll',
        category: 'Rolls',
        cuisine: 'North Indian',
        price: 95,
        description: 'Classic flaky egg-coated paratha with crunchy onions & kasundi.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/tet5mv0m7f3h7cf5sr2u',
        veg: false,
        hasEgg: true,
        rating: 4.4,
        deliveryMinutes: 18,
        isCombo: true,
      },
      {
        id: 'food_chicken_roll',
        restaurantId: 'rest_campus_rolls',
        restaurantName: 'Campus Wraps & Rolls',
        name: 'Roasted Chicken Cheese Wrap',
        category: 'Rolls',
        cuisine: 'Burgers',
        price: 155,
        description: 'Juicy herb chicken strips, cheddar & chipotle dressing.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/ujuxkzjevmwpfsdwgmky',
        veg: false,
        rating: 4.3,
        deliveryMinutes: 22,
      },
    ],
  },
  {
    id: 'rest_biryani_blues',
    name: 'Biryani Blues Campus',
    cuisines: ['Biryani', 'North Indian'],
    rating: 4.4,
    deliveryMinutes: 30,
    costForOne: 185,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/loewa9byhzqbomnrlaqf',
    vegOnly: false,
    offerTag: '20% OFF ON COMBOS',
    items: [
      {
        id: 'food_veg_biryani',
        restaurantId: 'rest_biryani_blues',
        restaurantName: 'Biryani Blues Campus',
        name: 'Subz Hyderabadi Biryani + Raita',
        category: 'Biryani',
        cuisine: 'Biryani',
        price: 165,
        description: 'Aromatic dum basmati rice with paneer, vegetables & burhani raita.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/gvto3hpqzszv5qnyn58z',
        veg: true,
        rating: 4.2,
        deliveryMinutes: 30,
      },
      {
        id: 'food_chicken_biryani',
        restaurantId: 'rest_biryani_blues',
        restaurantName: 'Biryani Blues Campus',
        name: 'Hyderabadi Chicken Dum Biryani (Solo)',
        category: 'Biryani',
        cuisine: 'Biryani',
        price: 199,
        description: 'Boneless dum chicken layered with saffron basmati & salan.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/loewa9byhzqbomnrlaqf',
        veg: false,
        rating: 4.6,
        deliveryMinutes: 30,
      },
      {
        id: 'food_family_feast_pack',
        restaurantId: 'rest_biryani_blues',
        restaurantName: 'Biryani Blues Campus',
        name: 'Hostel Squad Biryani Handi (Serves 3)',
        category: 'Biryani',
        cuisine: 'Biryani',
        price: 549,
        description: 'Large dum biryani handi with 3 raitas & double ka meetha.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/loewa9byhzqbomnrlaqf',
        veg: false,
        rating: 4.5,
        deliveryMinutes: 35,
      },
    ],
  },
  {
    id: 'rest_chaat_canteen',
    name: 'Dilli Chaat & Thali',
    cuisines: ['North Indian', 'Snacks'],
    rating: 4.3,
    deliveryMinutes: 25,
    costForOne: 130,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/wqrysplo0yzelnojrsrr',
    vegOnly: true,
    offerTag: '₹30 OFF',
    items: [
      {
        id: 'food_choley_bhature',
        restaurantId: 'rest_chaat_canteen',
        restaurantName: 'Dilli Chaat & Thali',
        name: 'Pindi Choley Bhature Combo',
        category: 'North Indian',
        cuisine: 'North Indian',
        price: 139,
        description: '2 puffy bhaturas with spiced pindi choley & aachar.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/artcc2j49vpgn4qi4mzj',
        veg: true,
        rating: 4.4,
        deliveryMinutes: 25,
      },
      {
        id: 'food_mini_dal_thali',
        restaurantId: 'rest_chaat_canteen',
        restaurantName: 'Dilli Chaat & Thali',
        name: 'Student Mini Dal Makhani Thali',
        category: 'North Indian',
        cuisine: 'North Indian',
        price: 129,
        description: 'Dal makhani, 2 butter rotis, jeera rice & boondi raita.',
        imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/wqrysplo0yzelnojrsrr',
        veg: true,
        rating: 4.3,
        deliveryMinutes: 24,
        isCombo: true,
      },
    ],
  },
];

const MOCK_INSTAMART_ITEMS: InstamartItem[] = [
  {
    id: 'im_maggi_4',
    name: 'Maggi 2-Minute Noodles (4-Pack)',
    category: 'Instant Meals',
    price: 56,
    mrp: 60,
    unit: '280 g',
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/f6ltzgp7iwmdx6saylwf',
    veg: true,
    comboTip: '₹14/meal midnight backup when mess is skipped',
  },
  {
    id: 'im_mtr_poha',
    name: 'MTR 3-Minute Khatta Meetha Poha (Pack of 2)',
    category: 'Ready to Eat',
    price: 58,
    mrp: 70,
    unit: '160 g',
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/fbpdhxhoi3fak1skagum',
    veg: true,
    comboTip: 'Just add hot water in hostel kettle — ₹29/breakfast',
  },
  {
    id: 'im_curd_paratha',
    name: 'iD Malabar Parotta (5 pcs) + Amul Masti Curd',
    category: 'Fresh Combos',
    price: 89,
    mrp: 105,
    unit: 'Combo Pack',
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/artcc2j49vpgn4qi4mzj',
    veg: true,
    comboTip: 'Pair with ₹50 mess/canteen dal or gravy — saves ₹70 vs restaurant meal',
  },
  {
    id: 'im_oats_milk',
    name: 'Quaker Oats (400g) + Amul Taaza Tetra (500ml)',
    category: 'Breakfast Staples',
    price: 94,
    mrp: 112,
    unit: '6 servings',
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/cxy4vqizob8enluegpyw',
    veg: true,
    comboTip: 'Covers 6 skipped hostel breakfasts at ₹16/bowl',
  },
  {
    id: 'im_eggs_bread',
    name: 'Farm Fresh Eggs (6 pcs) + Whole Wheat Bread',
    category: 'Protein Staples',
    price: 88,
    mrp: 98,
    unit: '6 eggs + 400g',
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/tet5mv0m7f3h7cf5sr2u',
    veg: false,
    comboTip: '3 high-protein hostel meals under ₹30 each',
  },
];

const MOCK_DINEOUT_RESTAURANTS: DineoutRestaurant[] = [
  {
    id: 'do_trups_kitchen',
    name: 'Trups Kitchen & Grill',
    cuisine: 'North Indian',
    area: 'Koramangala 4th Block (1.8 km from Campus)',
    rating: 4.5,
    avgCostForTwo: 650,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/artcc2j49vpgn4qi4mzj',
    slots: [
      { time: '7:30 PM', discountText: '20% OFF on Total Bill', available: true },
      { time: '8:15 PM', discountText: '25% OFF via Swiggy Dineout', available: true },
      { time: '9:00 PM', discountText: '15% OFF on Total Bill', available: true },
    ],
  },
  {
    id: 'do_toscano_bistro',
    name: 'Brew & Crust Pizza Bistro',
    cuisine: 'Italian',
    area: 'HSR Sector 2 (2.4 km from Campus)',
    rating: 4.4,
    avgCostForTwo: 720,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/e7we8fm43sq2mqasdrux',
    slots: [
      { time: '7:00 PM', discountText: '15% OFF + Free Garlic Bread', available: true },
      { time: '8:00 PM', discountText: '20% OFF via Swiggy Dineout', available: true },
      { time: '9:15 PM', discountText: '10% OFF on Total Bill', available: true },
    ],
  },
  {
    id: 'do_wok_n_bowl',
    name: 'Wok & Noodle Courtyard',
    cuisine: 'Pan-Asian',
    area: 'Campus High Street (0.9 km from Campus)',
    rating: 4.3,
    avgCostForTwo: 580,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/bnsrqraxiue5cksnrac3',
    slots: [
      { time: '7:30 PM', discountText: '25% OFF Student Hour', available: true },
      { time: '8:30 PM', discountText: '20% OFF via Swiggy Dineout', available: true },
    ],
  },
  {
    id: 'do_curry_leaf',
    name: 'Curry Leaf Coastal Diner',
    cuisine: 'South Indian',
    area: 'Indiranagar 100ft Rd (3.1 km from Campus)',
    rating: 4.6,
    avgCostForTwo: 600,
    imageUrl: 'https://res.cloudinary.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_208,h_208,c_fit/fbpdhxhoi3fak1skagum',
    slots: [
      { time: '7:45 PM', discountText: '15% OFF via Swiggy Dineout', available: true },
      { time: '8:45 PM', discountText: '20% OFF on Total Bill', available: true },
    ],
  },
];

export class MockSwiggyClient implements SwiggyClient {
  getMode(): 'mock' | 'mcp' {
    return 'mock';
  }

  async searchRestaurants(query: SearchRestaurantsQuery): Promise<RestaurantOption[]> {
    const filtered = MOCK_RESTAURANTS.map((rest) => {
      const items = rest.items.filter((item) => {
        if (query.dietary === 'veg' && !item.veg) return false;
        if (query.dietary === 'veg_egg' && !item.veg && !item.hasEgg) return false;
        if (query.maxPrice && item.price > query.maxPrice) return false;
        return true;
      });
      return { ...rest, items };
    }).filter((rest) => {
      if (rest.items.length === 0) return false;
      if (query.cuisine && query.cuisine.trim() !== '') {
        const needle = query.cuisine.toLowerCase();
        const matchCuisine = rest.cuisines.some((c) => c.toLowerCase().includes(needle));
        if (!matchCuisine) return true; // Keep as fallback sorted after matches
      }
      return true;
    });

    if (query.cuisine && query.cuisine.trim() !== '') {
      const needle = query.cuisine.toLowerCase();
      filtered.sort((a, b) => {
        const aMatch = a.cuisines.some((c) => c.toLowerCase().includes(needle)) ? 0 : 1;
        const bMatch = b.cuisines.some((c) => c.toLowerCase().includes(needle)) ? 0 : 1;
        return aMatch - bMatch || b.rating - a.rating;
      });
    }

    return filtered;
  }

  async getMenu(restaurantId: string): Promise<FoodItem[]> {
    const rest = MOCK_RESTAURANTS.find((r) => r.id === restaurantId);
    return rest ? rest.items : [];
  }

  async searchInstamart(query: SearchInstamartQuery): Promise<InstamartItem[]> {
    return MOCK_INSTAMART_ITEMS.filter((item) => {
      if (query.dietary === 'veg' && !item.veg) return false;
      if (query.maxPrice && item.price > query.maxPrice) return false;
      if (query.term && query.term.trim() !== '') {
        const needle = query.term.toLowerCase();
        return (
          item.name.toLowerCase().includes(needle) ||
          item.category.toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }

  async placeOrder(input: PlaceOrderInput): Promise<TrackedOrder> {
    const subtotal = input.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const deliveryFee = input.batchSlot ? BATCHED_DELIVERY_FEE : SOLO_DELIVERY_FEE;
    const deliverySaved = input.batchSlot ? SOLO_DELIVERY_FEE - BATCHED_DELIVERY_FEE : 0;
    const now = new Date().toISOString();

    return {
      id: `SWG-${Math.floor(100000 + Math.random() * 900000)}`,
      source: 'mock',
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
        ? `Batched drop at ${input.batchSlot.label} (${input.dropPoint})`
        : `Arriving in 26 mins to ${input.dropPoint}`,
      createdAt: now,
      updatedAt: now,
    };
  }

  async getOrderStatus(_orderId: string, createdAtIso?: string): Promise<OrderTrackingState> {
    if (!createdAtIso) return 'confirmed';
    const elapsedSec = (Date.now() - new Date(createdAtIso).getTime()) / 1000;
    if (elapsedSec > 90) return 'delivered';
    if (elapsedSec > 45) return 'batched_out_for_delivery';
    if (elapsedSec > 20) return 'preparing';
    if (elapsedSec > 5) return 'confirmed';
    return 'scheduled';
  }

  async searchDineout(query: SearchDineoutQuery): Promise<DineoutRestaurant[]> {
    const sorted = [...MOCK_DINEOUT_RESTAURANTS].filter((rest) => {
      if (!query.maxBudgetPerPerson) return true;
      return rest.avgCostForTwo / 2 <= query.maxBudgetPerPerson + 80;
    });

    if (query.cuisine && query.cuisine.trim() !== '') {
      const needle = query.cuisine.toLowerCase();
      sorted.sort((a, b) => {
        const aMatch = a.cuisine.toLowerCase().includes(needle) ? 0 : 1;
        const bMatch = b.cuisine.toLowerCase().includes(needle) ? 0 : 1;
        return aMatch - bMatch || b.rating - a.rating;
      });
    }

    return sorted.slice(0, 3);
  }

  async bookDineoutSlot(input: BookDineoutInput): Promise<BookDineoutResult> {
    return {
      bookingId: `DO-${Math.floor(10000 + Math.random() * 89999)}`,
      confirmationCode: `SWG${Math.floor(1000 + Math.random() * 8999)}`,
      status: 'confirmed',
      restaurantId: input.restaurantId,
      restaurantName: input.restaurantName,
      slotTime: input.slotTime,
      date: input.date,
      partySize: input.partySize,
      source: 'mock',
    };
  }
}
