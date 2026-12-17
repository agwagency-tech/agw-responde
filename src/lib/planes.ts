import type { Database } from "@/lib/supabase/database.types";

type Plan = Database["public"]["Enums"]["plan_agw"];

/** Minutos incluidos por plan (decisión del 17-dic-2026). */
export const MINUTOS_POR_PLAN: Record<Plan, number> = {
  starter: 300,
  growth: 600,
  business: 1200,
};

export const PRECIO_EXCESO_EUR = 0.25;
