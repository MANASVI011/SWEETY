import { Sunrise, Coffee, Sun, Moon } from "lucide-react";

export const icons = [Sunrise, Coffee, Sun, Moon];
export const display = (day: string) =>
  new Date(day + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
