import { z } from "zod";

export const numericReadingSchema = z.object({
  value: z
    .string()
    .min(1, "Enter a value")
    .refine((v) => !Number.isNaN(Number(v)), "Enter a valid number"),
});
export type NumericReadingValues = z.infer<typeof numericReadingSchema>;

export const fuelLevelSchema = z.object({
  value: z
    .string()
    .min(1, "Enter a value")
    .refine((v) => {
      const n = Number(v);
      return !Number.isNaN(n) && n >= 0 && n <= 100;
    }, "Enter a percentage from 0 to 100"),
});
export type FuelLevelValues = z.infer<typeof fuelLevelSchema>;

export const attestationSchema = z.object({
  attested: z.literal(true, { message: "You must certify this inspection before submitting" }),
});
export type AttestationValues = z.infer<typeof attestationSchema>;
