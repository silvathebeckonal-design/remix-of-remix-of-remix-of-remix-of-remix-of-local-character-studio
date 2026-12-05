import { describe, expect, it } from "vitest";
import { isValidName, migrateProfile } from "@/lib/profile";

describe("offline profile identity", () => {
  it("accepts a regular name with spaces and punctuation without a username", () => {
    expect(isValidName("Alex O'Connor")).toBe(true);
    expect(isValidName("李 明")).toBe(true);
    expect(isValidName(" ")).toBe(false);
  });
  it("preserves an existing regular name and discards online identity fields", () => {
    expect(migrateProfile({ displayName: "Alex O'Connor", username: "alex123", avatar: "photo", bio: "My bio" })).toEqual({ name: "Alex O'Connor", avatar: "photo", bio: "My bio" });
  });
});