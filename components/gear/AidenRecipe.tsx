import { Row } from "@/components/ui";
import type { AidenProfile } from "@/lib/types";

/** The numbers to dial into the brewer, step by step. */
export default function AidenRecipe({ p }: { p: AidenProfile }) {
  return (
    <div>
      <Row k="Coffee / water" v={`${p.coffeeG}g / ${p.waterG}g · 1:${(p.waterG / p.coffeeG).toFixed(1)}`} />
      <Row k="Bloom" v={`${p.tempF}°F · ${p.bloomWaterG}g (${(p.bloomWaterG / p.coffeeG).toFixed(1)}×) · ${p.bloomTimeS}s`} />
      {p.pours.map((pour) => (
        <Row key={pour.sequence} k={`Pulse ${pour.sequence}`} v={`${pour.tempF}°F${pour.pauseS ? ` · +${pour.pauseS}s` : ""}`} />
      ))}
    </div>
  );
}
