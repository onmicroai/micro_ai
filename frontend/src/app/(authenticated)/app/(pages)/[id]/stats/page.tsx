"use client";

import { use } from "react";
import MicroappStatsContent from "./MicroappStatsContent";

export default function StatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <MicroappStatsContent hashId={id} />;
}
