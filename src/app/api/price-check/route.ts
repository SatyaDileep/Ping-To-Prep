import { NextResponse } from "next/server";
import { PRICE_PLATFORMS, type PricePlatformId } from "@/lib/price-tracker";

interface LiveOffer {
  platform: PricePlatformId;
  title: string;
  price: number;
  url?: string;
}

/**
 * Provider-agnostic ingredient price comparison endpoint.
 *
 * Always returns direct search links for Swiggy Instamart, Blinkit, Amazon, and Flipkart
 * at ₹0 cost. When PRICE_AGGREGATOR_URL (+ optional PRICE_AGGREGATOR_API_KEY) is configured,
 * it proxies the query to your aggregator service and merges any live offers returned.
 */
export async function POST(request: Request) {
  let query = "";
  try {
    const body = (await request.json()) as { query?: unknown };
    query = typeof body.query === "string" ? body.query.trim().slice(0, 80) : "";
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (query.length < 2) {
    return NextResponse.json({ error: "Enter at least 2 characters to compare prices." }, { status: 400 });
  }

  const links = PRICE_PLATFORMS.map((platform) => ({
    id: platform.id,
    name: platform.name,
    url: platform.searchUrl(query),
  }));

  const aggregatorUrl = process.env.PRICE_AGGREGATOR_URL?.trim();
  const aggregatorKey = process.env.PRICE_AGGREGATOR_API_KEY?.trim();

  if (!aggregatorUrl) {
    return NextResponse.json({
      query,
      mode: "links" as const,
      offers: [] as LiveOffer[],
      links,
      message: "Quick-launch links ready. Set PRICE_AGGREGATOR_URL to enable live automated price feeds.",
    });
  }

  try {
    const endpoint = new URL(aggregatorUrl);
    endpoint.searchParams.set("q", query);
    const headers: Record<string, string> = { Accept: "application/json" };
    if (aggregatorKey) {
      headers.Authorization = `Bearer ${aggregatorKey}`;
      headers["x-api-key"] = aggregatorKey;
    }

    const upstream = await fetch(endpoint.toString(), {
      headers,
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json({
        query,
        mode: "links" as const,
        offers: [] as LiveOffer[],
        links,
        message: `Live aggregator returned ${upstream.status}. Showing quick-launch links.`,
      });
    }

    const data = (await upstream.json()) as { offers?: unknown };
    const offers: LiveOffer[] = Array.isArray(data.offers)
      ? data.offers
          .filter(
            (entry): entry is LiveOffer =>
              Boolean(entry) &&
              typeof entry === "object" &&
              typeof (entry as LiveOffer).price === "number" &&
              typeof (entry as LiveOffer).title === "string" &&
              ["instamart", "blinkit", "amazon", "flipkart"].includes((entry as LiveOffer).platform),
          )
          .slice(0, 12)
      : [];

    return NextResponse.json({
      query,
      mode: offers.length > 0 ? ("live" as const) : ("links" as const),
      offers,
      links,
    });
  } catch {
    return NextResponse.json({
      query,
      mode: "links" as const,
      offers: [] as LiveOffer[],
      links,
      message: "Live aggregator was unreachable. Showing quick-launch links.",
    });
  }
}
