import { describe, expect, it } from "vitest";
import { parseServerEnv } from "@/config/env";

const base = {
  SUPABASE_URL: "https://demo.supabase.co",
  SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};

describe("parseServerEnv", () => {
  it("acepta la configuración mínima", () => {
    expect(parseServerEnv(base).SUPABASE_URL).toBe(base.SUPABASE_URL);
  });

  it("falla si falta una variable obligatoria y no muestra valores", () => {
    const { SUPABASE_SERVICE_ROLE_KEY: _omit, ...rest } = base;
    void _omit;
    expect(() => parseServerEnv({ ...rest, SUPABASE_ANON_KEY: "secreto-anon" })).toThrow(
      /SUPABASE_SERVICE_ROLE_KEY/,
    );
    try {
      parseServerEnv({ ...rest, SUPABASE_ANON_KEY: "secreto-anon" });
    } catch (e) {
      expect(String(e)).not.toContain("secreto-anon");
    }
  });

  it("rechaza una URL de Supabase mal formada", () => {
    expect(() => parseServerEnv({ ...base, SUPABASE_URL: "no-es-url" })).toThrow(/SUPABASE_URL/);
  });
});
