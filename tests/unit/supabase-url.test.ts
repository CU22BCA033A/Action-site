import { describe, expect, it } from "vitest";
import { supabaseOrigin, supabaseUrlHasPath } from "@/lib/supabase-url";

describe("Supabase project address", () => {
  it("keeps only the project address, whatever was pasted", () => {
    expect(supabaseOrigin("https://abcd.supabase.co/rest/v1/")).toBe("https://abcd.supabase.co");
    expect(supabaseOrigin("https://abcd.supabase.co/")).toBe("https://abcd.supabase.co");
    expect(supabaseOrigin(" abcd.supabase.co ")).toBe("https://abcd.supabase.co");
    expect(supabaseOrigin("https://abcd.supabase.co")).toBe("https://abcd.supabase.co");
    expect(supabaseOrigin("")).toBe("");
    expect(supabaseOrigin("not a url at all")).toBe("");
  });
  it("notices extra text after the address", () => {
    expect(supabaseUrlHasPath("https://abcd.supabase.co/rest/v1/")).toBe(true);
    expect(supabaseUrlHasPath("https://abcd.supabase.co/")).toBe(false);
  });
});
