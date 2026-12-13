import {
  AppState,
  MessDishRating,
  MessMeal,
  PersonaPreset,
  SquadPoll,
} from '@/types/autopilot';

export const DEMO_PERSONAS: PersonaPreset[] = [
  {
    id: 'aarav_day18',
    label: 'Aarav · Day 18 (Hero)',
    badge: 'Hostel + Mess Paid',
    description: '₹1,650 left of ₹4,000/mo · Mess Backup + Batch Drop',
    profile: {
      id: 'aarav_day18',
      name: 'Aarav',
      segment: 'hostel_mess',
      monthlyBudget: 4000,
      spentThisMonth: 2350,
      currentDayOfMonth: 18,
      totalDaysInMonth: 30,
      dietaryPref: 'veg_egg',
      preferredCuisines: ['North Indian', 'South Indian', 'Bowls'],
      campusDropPoint: 'Hostel Block C Gate',
      onboarded: true,
    },
  },
  {
    id: 'riya_day22',
    label: 'Riya · Day 22 (Low Budget)',
    badge: '₹450 Left · Alert',
    description: 'Day 22 of 30 with ₹450 left · Tests Budget Guard & Hard Stop',
    profile: {
      id: 'riya_day22',
      name: 'Riya',
      segment: 'hostel_mess',
      monthlyBudget: 4000,
      spentThisMonth: 3550,
      currentDayOfMonth: 22,
      totalDaysInMonth: 30,
      dietaryPref: 'veg',
      preferredCuisines: ['South Indian', 'North Indian'],
      campusDropPoint: 'Girls Hostel Gate 2',
      onboarded: true,
    },
  },
  {
    id: 'kabir_day5',
    label: 'Kabir · Day 5 (Day Scholar)',
    badge: 'Day Scholar',
    description: 'Day 5 of 30 with ₹3,400 left · No Mess module, Budget + Squad only',
    profile: {
      id: 'kabir_day5',
      name: 'Kabir',
      segment: 'day_scholar',
      monthlyBudget: 3500,
      spentThisMonth: 100,
      currentDayOfMonth: 5,
      totalDaysInMonth: 30,
      dietaryPref: 'non_veg',
      preferredCuisines: ['Biryani', 'Rolls', 'North Indian'],
      campusDropPoint: 'Main Academic Block',
      onboarded: true,
    },
  },
  {
    id: 'neha_nomess',
    label: 'Neha · Hostel (No Mess)',
    badge: 'Hostel No Mess',
    description: '₹3,600 left of ₹6,000/mo · Campus Batch + Budget Guard',
    profile: {
      id: 'neha_nomess',
      name: 'Neha',
      segment: 'hostel_no_mess',
      monthlyBudget: 6000,
      spentThisMonth: 2400,
      currentDayOfMonth: 12,
      totalDaysInMonth: 30,
      dietaryPref: 'veg_egg',
      preferredCuisines: ['Bowls', 'South Indian', 'Biryani'],
      campusDropPoint: 'PG Lane North Gate',
      onboarded: true,
    },
  },
];

export const SEED_MESS_MENU: MessMeal[] = [
  {
    id: 'mon_lunch',
    day: 'Monday',
    dayIndex: 0,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Rajma Masala', 'Jeera Rice', 'Aloo Gobhi', 'Roti'],
  },
  {
    id: 'mon_dinner',
    day: 'Monday',
    dayIndex: 0,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Tinda Masala', 'Lauki Dal', 'Plain Rice', 'Roti'],
  },
  {
    id: 'tue_lunch',
    day: 'Tuesday',
    dayIndex: 1,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Chole Bhature', 'Boondi Raita', 'Onion Salad'],
  },
  {
    id: 'tue_dinner',
    day: 'Tuesday',
    dayIndex: 1,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Soya Chunk Curry', 'Karela Sabzi', 'Dal Tadka', 'Rice'],
  },
  {
    id: 'wed_lunch',
    day: 'Wednesday',
    dayIndex: 2,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Kadhi Pakora', 'Steamed Rice', 'Bhindi Fry'],
  },
  {
    id: 'wed_dinner',
    day: 'Wednesday',
    dayIndex: 2,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Paneer Butter Masala', 'Dal Makhani', 'Naan', 'Gulab Jamun'],
  },
  {
    id: 'thu_lunch',
    day: 'Thursday',
    dayIndex: 3,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Ghiya Chana Dal', 'Arbi Fry', 'Plain Rice', 'Roti'],
  },
  {
    id: 'thu_dinner',
    day: 'Thursday',
    dayIndex: 3,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Egg Curry', 'Aloo Matar', 'Jeera Rice', 'Roti'],
  },
  {
    id: 'fri_lunch',
    day: 'Friday',
    dayIndex: 4,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Sambhar Rice', 'Cabbage Poriyal', 'Curd Rice'],
  },
  {
    id: 'fri_dinner',
    day: 'Friday',
    dayIndex: 4,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Veg Pulao', 'Baingan Bharta', 'Boondi Raita'],
  },
  {
    id: 'sat_lunch',
    day: 'Saturday',
    dayIndex: 5,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Plain Khichdi', 'Papad', 'Pickle'],
  },
  {
    id: 'sat_dinner',
    day: 'Saturday',
    dayIndex: 5,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Chana Masala', 'Poori', 'Sooji Halwa'],
  },
  {
    id: 'sun_lunch',
    day: 'Sunday',
    dayIndex: 6,
    mealType: 'Lunch',
    timeLabel: '12:30 PM',
    dishes: ['Veg Biryani', 'Mirchi Ka Salan', 'Raita'],
  },
  {
    id: 'sun_dinner',
    day: 'Sunday',
    dayIndex: 6,
    mealType: 'Dinner',
    timeLabel: '8:00 PM',
    dishes: ['Masala Dosa', 'Sambhar', 'Coconut Chutney'],
  },
];

export const SEED_DISH_RATINGS: Record<string, MessDishRating> = {
  'Tinda Masala': 'skip',
  'Lauki Dal': 'skip',
  'Soya Chunk Curry': 'skip',
  'Karela Sabzi': 'skip',
  'Ghiya Chana Dal': 'skip',
  'Arbi Fry': 'skip',
  'Plain Khichdi': 'skip',
  'Rajma Masala': 'like',
  'Chole Bhature': 'like',
  'Paneer Butter Masala': 'like',
  'Egg Curry': 'like',
  'Veg Biryani': 'like',
  'Masala Dosa': 'like',
};

export const SEED_SQUAD_POLL: SquadPoll = {
  id: 'squad_hostel_c',
  title: 'Friday Post-Exam Squad Dinner',
  shareCode: 'SWG-C402',
  targetDate: 'This Friday · 8:00 PM',
  members: [
    {
      id: 'm1',
      name: 'Aarav (You)',
      voted: true,
      cuisine: 'North Indian',
      maxBudgetPerPerson: 320,
      datePref: 'Friday 8 PM',
    },
    {
      id: 'm2',
      name: 'Diya',
      voted: true,
      cuisine: 'North Indian',
      maxBudgetPerPerson: 350,
      datePref: 'Friday 8 PM',
    },
    {
      id: 'm3',
      name: 'Rohan',
      voted: true,
      cuisine: 'Pan-Asian',
      maxBudgetPerPerson: 300,
      datePref: 'Friday 8 PM',
    },
    {
      id: 'm4',
      name: 'Meera',
      voted: false,
      cuisine: 'North Indian',
      maxBudgetPerPerson: 350,
      datePref: 'Friday 8 PM',
    },
    {
      id: 'm5',
      name: 'Vikram',
      voted: false,
      cuisine: 'Italian',
      maxBudgetPerPerson: 380,
      datePref: 'Friday 8 PM',
    },
  ],
};

export const SAMPLE_MESS_TEXT = `Monday Lunch: Rajma Masala, Jeera Rice, Aloo Gobhi, Roti
Monday Dinner: Tinda Masala, Lauki Dal, Plain Rice, Roti
Tuesday Lunch: Chole Bhature, Boondi Raita, Onion Salad
Tuesday Dinner: Soya Chunk Curry, Karela Sabzi, Dal Tadka, Rice
Wednesday Lunch: Kadhi Pakora, Steamed Rice, Bhindi Fry
Wednesday Dinner: Paneer Butter Masala, Dal Makhani, Naan, Gulab Jamun
Thursday Lunch: Ghiya Chana Dal, Arbi Fry, Plain Rice, Roti
Thursday Dinner: Egg Curry, Aloo Matar, Jeera Rice, Roti
Friday Lunch: Sambhar Rice, Cabbage Poriyal, Curd Rice
Friday Dinner: Veg Pulao, Baingan Bharta, Boondi Raita
Saturday Lunch: Plain Khichdi, Papad, Pickle
Saturday Dinner: Chana Masala, Poori, Sooji Halwa
Sunday Lunch: Veg Biryani, Mirchi Ka Salan, Raita
Sunday Dinner: Masala Dosa, Sambhar, Coconut Chutney`;

export function buildSeedState(personaId = 'aarav_day18'): AppState {
  const preset = DEMO_PERSONAS.find((p) => p.id === personaId) ?? DEMO_PERSONAS[0];
  return {
    activePersonaId: preset.id,
    profile: { ...preset.profile },
    messMenu: SEED_MESS_MENU,
    dishRatings: { ...SEED_DISH_RATINGS },
    orders: [],
    squadPoll: structuredClone(SEED_SQUAD_POLL),
    agentLogs: [
      {
        id: 'log_seed_1',
        timestamp: new Date().toISOString(),
        toolName: 'check_budget',
        source: 'agent',
        input: { personaId: preset.id, day: preset.profile.currentDayOfMonth },
        outputSummary: `Loaded ${preset.profile.name} (${preset.profile.segment}) — ₹${
          preset.profile.monthlyBudget - preset.profile.spentThisMonth
        } left for ${preset.profile.totalDaysInMonth - preset.profile.currentDayOfMonth} days.`,
        durationMs: 4,
        status: 'ok',
      },
    ],
    impactAssumptions: {
      totalHostelStudents: 1200,
      ordersPerStudentMonth: 6,
      skipperSharePct: 35,
      avgOrderValue: 185,
      avgBatchSize: 4,
      soloDeliveryCost: 39,
      batchedDeliveryCost: 9,
    },
  };
}
