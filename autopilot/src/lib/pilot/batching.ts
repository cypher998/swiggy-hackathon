import { BatchSlot } from '@/types/autopilot';

/**
 * PILOT LOGIC (SIMULATED)
 * -----------------------
 * Swiggy MCP does not currently expose campus batching or consolidated hostel drop slots.
 * This module simulates campus drop consolidation and shared delivery-fee savings for the
 * Food for Thought 2.0 pilot prototype.
 */

export const SOLO_DELIVERY_FEE = 39;
export const BATCHED_DELIVERY_FEE = 9;

export function getPilotBatchSlots(dropPoint: string): BatchSlot[] {
  return [
    {
      id: 'slot_lunch_1315',
      label: '1:15 PM Lunch Drop',
      mealWindow: 'Lunch',
      cutoffTime: '12:35 PM',
      dropPoint,
      joinedStudents: 7,
      maxStudents: 12,
      soloDeliveryFee: SOLO_DELIVERY_FEE,
      batchedDeliveryFee: BATCHED_DELIVERY_FEE,
      savings: SOLO_DELIVERY_FEE - BATCHED_DELIVERY_FEE,
      isSimulatedPilot: true,
    },
    {
      id: 'slot_dinner_2030',
      label: '8:30 PM Dinner Drop',
      mealWindow: 'Dinner',
      cutoffTime: '7:45 PM',
      dropPoint,
      joinedStudents: 11,
      maxStudents: 15,
      soloDeliveryFee: SOLO_DELIVERY_FEE,
      batchedDeliveryFee: BATCHED_DELIVERY_FEE,
      savings: SOLO_DELIVERY_FEE - BATCHED_DELIVERY_FEE,
      isSimulatedPilot: true,
    },
  ];
}
