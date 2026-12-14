import { createClient } from 'genlayer-js';
import { studionet, testnetBradbury, testnetClarke } from 'genlayer-js/chains';
import { TransactionStatus } from 'genlayer-js/types';

export type NetworkKey = 'studionet' | 'testnetBradbury' | 'testnetClarke';

const CHAINS = {
  studionet,
  testnetBradbury,
  testnetClarke,
};

export const DEFAULT_CONTRACT_ADDRESS =
  (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) ||
  '0x0000000000000000000000000000000000000000';

export const DEFAULT_NETWORK: NetworkKey =
  (import.meta.env.VITE_GENLAYER_NETWORK as NetworkKey) || 'studionet';

export interface AnalysisResult {
  topic?: string;
  sentiment?: 'Bullish' | 'Bearish' | 'Neutral' | string;
  confidence?: number;
  summary?: string;
  error?: string;
}

export function getReadClient(network: NetworkKey = DEFAULT_NETWORK) {
  return createClient({
    chain: CHAINS[network],
  });
}

export async function fetchTotalQueries(
  contractAddress: `0x${string}`,
  network: NetworkKey = DEFAULT_NETWORK
): Promise<number> {
  const client = getReadClient(network);
  const total = await client.readContract({
    address: contractAddress,
    functionName: 'get_total_queries',
    args: [],
  });
  return Number(total ?? 0);
}

export async function fetchAnalysis(
  contractAddress: `0x${string}`,
  topic: string,
  network: NetworkKey = DEFAULT_NETWORK
): Promise<AnalysisResult> {
  const client = getReadClient(network);
  const raw = await client.readContract({
    address: contractAddress,
    functionName: 'get_analysis',
    args: [topic],
  });

  if (typeof raw === 'string') {
    return JSON.parse(raw) as AnalysisResult;
  }
  return raw as AnalysisResult;
}

export async function submitNarrativeAnalysis(
  contractAddress: `0x${string}`,
  walletAddress: `0x${string}`,
  topic: string,
  sourceUrl: string,
  network: NetworkKey = DEFAULT_NETWORK
) {
  const ethereum = (window as unknown as { ethereum?: unknown }).ethereum;
  if (!ethereum) {
    throw new Error('No browser wallet detected. Please install MetaMask.');
  }

  const writeClient = createClient({
    chain: CHAINS[network],
    account: walletAddress,
    provider: ethereum as never,
  });

  await writeClient.connect(network);

  const txHash = await writeClient.writeContract({
    address: contractAddress,
    functionName: 'analyze_narrative',
    args: [topic, sourceUrl],
    value: BigInt(0),
  });

  const receipt = await writeClient.waitForTransactionReceipt({
    hash: txHash,
    status: TransactionStatus.ACCEPTED,
  });

  return { txHash, receipt };
}
