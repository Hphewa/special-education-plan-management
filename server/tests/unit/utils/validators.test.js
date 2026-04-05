import { describe, test, expect } from "@jest/globals";
import {
  isStrongPassword,
  isValidPhone,
  isValidNIC,
} from "../../../src/utils/validators.js";

describe("validators", () => {
  describe("isStrongPassword", () => {
    test("returns true for valid strong password", () => {
      expect(isStrongPassword("Abcd1234@")).toBe(true);
    });

    test("returns false if missing uppercase", () => {
      expect(isStrongPassword("abcd1234@")).toBe(false);
    });

    test("returns false if missing number", () => {
      expect(isStrongPassword("Abcdefg@")).toBe(false);
    });

    test("returns false if missing special character", () => {
      expect(isStrongPassword("Abcd1234")).toBe(false);
    });

    test("returns false if too short", () => {
      expect(isStrongPassword("Ab1@")).toBe(false);
    });
  });

  describe("isValidPhone", () => {
    test("returns true for 9-digit phone", () => {
      expect(isValidPhone("771234567")).toBe(true);
    });

    test("returns true for 10-digit phone", () => {
      expect(isValidPhone("0771234567")).toBe(true);
    });

    test("returns true for 12-digit phone", () => {
      expect(isValidPhone("947712345678")).toBe(true);
    });

    test("returns false for invalid phone", () => {
      expect(isValidPhone("07A1234567")).toBe(false);
      expect(isValidPhone("123")).toBe(false);
      expect(isValidPhone("")).toBe(false);
    });
  });

  describe("isValidNIC", () => {
    test("returns true for old NIC", () => {
      expect(isValidNIC("123456789V")).toBe(true);
      expect(isValidNIC("123456789x")).toBe(true);
    });

    test("returns true for new NIC", () => {
      expect(isValidNIC("200012345678")).toBe(true);
    });

    test("returns false for invalid NIC", () => {
      expect(isValidNIC("12345")).toBe(false);
      expect(isValidNIC("abcdef")).toBe(false);
      expect(isValidNIC("ABC123")).toBe(false);
    });
  });
});