import { ChainId, ChartInput } from "./types";

export function generateDiscordTimestamp(
  date: Date | number,
  style: "t" | "T" | "d" | "D" | "f" | "F" | "R" = "f"
): string {
  const timestamp = Math.floor(date instanceof Date ? date.getTime() / 1000 : date / 1000);
  return `<t:${timestamp}:${style}>`;
}

export function timeAgo(timestamp: number): string {
  const now = Date.now();
  const diffMs = timestamp - now; // negative = past

  const seconds = Math.round(diffMs / 1000);
  const minutes = Math.round(seconds / 60);
  const hours   = Math.round(minutes / 60);
  const days    = Math.round(hours / 24);

  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (Math.abs(seconds) < 60) return rtf.format(seconds, "second");
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  if (Math.abs(hours)   < 24) return rtf.format(hours, "hour");
  return rtf.format(days, "day");
}


export function spaceOutEntries(
  data: ChartInput,
  suggestedTimestamps: number[]
): ChartInput {
  const dataTimestamps = data.map(([timestamp]) => timestamp);
  const result: ChartInput = [];

  for (const suggested of suggestedTimestamps) {
    const closestTimestamp = dataTimestamps.reduce((closest, current) =>
      Math.abs(current - suggested) < Math.abs(closest - suggested)
        ? current
        : closest
    );

    const entry = data.find(([timestamp]) => timestamp === closestTimestamp);

    if (entry && !result.some(e => e[0] === entry[0])) {
      result.push(entry);
    }
  }

  return result;
}

export function getSuggestedEntryTimestamps(data: ChartInput): number[] {
  const monthlyDateInterger = 2635200000; // 30.5 days in ms
  const currentDateMs = new Date().getTime();
  const initalDate = data[0][0];

  const monthlyDates: number[] = [];
  for (
    let currentLoggedDate = initalDate;
    currentLoggedDate < currentDateMs;
    currentLoggedDate += monthlyDateInterger
  ) {
    monthlyDates.push(currentLoggedDate);
  }

  const finalEntryTimestamp = data[data.length - 1][0];
  if (finalEntryTimestamp !== monthlyDates[monthlyDates.length - 1]) {
    monthlyDates.push(data[data.length - 1][0]);
  }

  return monthlyDates;
};

export function etherscanLink(
  addressOrTxHash: string,
  opts: {
    type: "address" | "tx" | "token";
    chainId?: ChainId;
  }
) {
  const baseUrl = getEtherscanBaseUrl(opts.chainId);

  switch (opts.type) {
    case "address":
      return `${baseUrl}/address/${addressOrTxHash}`;
    case "tx":
      return `${baseUrl}/tx/${addressOrTxHash}`;
    case "token":
      return `${baseUrl}/token/${addressOrTxHash}`;
    default:
      throw new Error("Invalid etherscan link type");
  }
}

export function getEtherscanBaseUrl(chainId?: ChainId): string {

  let hostname;
  switch (chainId) {
    case 1:
      hostname = "etherscan.io";
      break;
    case 8453:
      hostname = "basescan.org";
      break;
    case 10:
      hostname = "optimistic.etherscan.io";
      break;
    case 42161:
      hostname = "arbiscan.io";
      break;
  }

  if (!hostname) {
    throw new Error(`Unsupported chainId: ${chainId}`);
  }

  return `https://${hostname}`;
}

