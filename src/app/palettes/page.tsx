import type { Metadata } from "next";
import { PaletteBoard } from "@/components/PaletteBoard";

export const metadata: Metadata = {
  title: "My palettes · Thread Index",
};

export default function PalettesPage() {
  return <PaletteBoard />;
}
