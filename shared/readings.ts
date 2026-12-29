export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
export const rangeError = "Enter a whole number from 40 to 600 mg/dl.";
export const missingError = "Please enter a glucose value.";
export function validValue(value: number) {
  return Number.isInteger(value) && value >= 40 && value <= 600;
}
