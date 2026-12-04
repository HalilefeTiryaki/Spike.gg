import { NextResponse } from "next/server";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import type { UnifiedEsportsData } from "@/types/esports";

/**
 * Toplanmış verinin JSON uç noktası.
 *
 * Arayüz bu yolu kullanmak zorunda değil (sunucu bileşeni doğrudan servisi
 * çağırır); uç nokta harici istemciler, hata ayıklama ve ileride mobil
 * istemci için hazırdır.
 */
const REVALIDATE_SECONDS = 120;

export const revalidate = 120;

export async function GET(): Promise<NextResponse<UnifiedEsportsData>> {
  const data = await fetchAggregatedEsportsData();

  return NextResponse.json(data, {
    headers: {
      "cache-control": `public, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=600`,
    },
  });
}
