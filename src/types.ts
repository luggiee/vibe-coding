export interface FoodEntry {
  id: string;
  timestamp: number;
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  imageUrl?: string;
}

export interface WaterEntry {
  id: string;
  timestamp: number;
  amountMl: number;
}

export interface DailyStats {
  date: string; // YYYY-MM-DD
  foodEntries: FoodEntry[];
  waterEntries: WaterEntry[];
  targetCalories: number;
  targetWater: number;
}
