import React, { useEffect, useState } from 'react';
import {
  AnalysisResult,
  DEFAULT_CONTRACT_ADDRESS,
  DEFAULT_NETWORK,
  fetchAnalysis,
  fetchTotalQueries,
  NetworkKey,
  submitNarrativeAnalysis,
} from './lib/genlayer';

export default function App() {
  const [contractAddress, setContractAddress] = useState<string>(DEFAULT_CONTRACT_ADDRESS);
  const [network, setNetwork] = useState<NetworkKey>(DEFAULT_NETWORK);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [totalQueries, setTotalQueries] = useState<number | null>(null);

  const [topic, setTopic] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [txStatus, setTxStatus] = useState<string>('');

  const [searchTopic, setSearchTopic] = useState('');
  const [reading, setReading] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>('');

  const isValidAddress = /^0x[a-fA-F0-9]{40}$/.test(contractAddress);

  const loadStats = async () => {
    if (!isValidAddress) return;
    try {
      const count = await fetchTotalQueries(contractAddress as `0x${string}`, network);
      setTotalQueries(count);
    } catch {
      // Ignore if contract is not yet deployed on selected network
    }
  };

  useEffect(() => {
    loadStats();
  }, [contractAddress, network]);

  const connectWallet = async () => {
    setError('');
    try {
      const ethereum = (window as unknown as {
        ethereum?: { request: (args: { method: string }) => Promise<string[]> };
      }).ethereum;
      if (!ethereum) {
        setError('MetaMask or an EVM wallet is required.');
        return;
      }
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      if (accounts?.[0]) {
        setWalletAddress(accounts[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect wallet');
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTxStatus('');

    if (!isValidAddress) {
      setError('Please enter a valid deployed GenPulseOracle contract address.');
      return;
    }
    if (!walletAddress) {
      setError('Please connect your wallet first.');
      return;
    }

    setSubmitting(true);
    setTxStatus('Submitting transaction to GenLayer validators for LLM consensus...');
    try {
      const { txHash } = await submitNarrativeAnalysis(
        contractAddress as `0x${string}`,
        walletAddress as `0x${string}`,
        topic.trim(),
        sourceUrl.trim(),
        network
      );
      setTxStatus(`Consensus reached! Tx: ${txHash}`);
      setSearchTopic(topic.trim());
      const result = await fetchAnalysis(
        contractAddress as `0x${string}`,
        topic.trim(),
        network
      );
      setAnalysis(result);
      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed');
      setTxStatus('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAnalysis(null);

    if (!isValidAddress) {
      setError('Please enter a valid deployed GenPulseOracle contract address.');
      return;
    }

    setReading(true);
    try {
      const result = await fetchAnalysis(
        contractAddress as `0x${string}`,
        searchTopic.trim(),
        network
      );
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read analysis from contract');
    } finally {
      setReading(false);
    }
  };

  const sentimentColor =
    analysis?.sentiment === 'Bullish'
      ? '#22c55e'
      : analysis?.sentiment === 'Bearish'
      ? '#ef4444'
      : '#eab308';

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 20px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>GenPulse Oracle</h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8' }}>
            AI-Powered Sentiment & Event Consensus Oracle on GenLayer
          </p>
        </div>
        <button
          onClick={connectWallet}
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            background: walletAddress ? '#1e293b' : '#6366f1',
            color: '#fff',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'Connect Wallet'}
        </button>
      </header>

      <section style={{ background: '#111827', padding: 16, borderRadius: 12, marginBottom: 24, border: '1px solid #1f2937' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: 12, alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>
              Deployed Contract Address (GenPulseOracle)
            </label>
            <input
              value={contractAddress}
              onChange={(e) => setContractAddress(e.target.value)}
              placeholder="0x..."
              style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #374151', background: '#0b0f19', color: '#fff', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>
              GenLayer Network
            </label>
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value as NetworkKey)}
              style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #374151', background: '#0b0f19', color: '#fff' }}
            >
              <option value="studionet">StudioNet</option>
              <option value="testnetBradbury">Testnet Bradbury</option>
              <option value="testnetClarke">Testnet Clarke</option>
            </select>
          </div>
          <div style={{ padding: '10px 14px', background: '#1e293b', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>TOTAL QUERIES</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{totalQueries ?? '-'}</div>
          </div>
        </div>
      </section>

      {error && (
        <div style={{ background: '#450a0a', border: '1px solid #ef4444', color: '#fca5a5', padding: 12, borderRadius: 8, marginBottom: 20 }}>
          {error}
        </div>
      )}

      {txStatus && (
        <div style={{ background: '#052e16', border: '1px solid #22c55e', color: '#86efac', padding: 12, borderRadius: 8, marginBottom: 20 }}>
          {txStatus}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <form onSubmit={handleAnalyze} style={{ background: '#111827', padding: 20, borderRadius: 12, border: '1px solid #1f2937' }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>1. Submit Narrative (analyze_narrative)</h2>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>Topic</label>
            <input
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. ETH ETF Inflows"
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #374151', background: '#0b0f19', color: '#fff', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>Source URL</label>
            <input
              required
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #374151', background: '#0b0f19', color: '#fff', boxSizing: 'border-box' }}
            />
          </div>
          <button
            disabled={submitting}
            type="submit"
            style={{ width: '100%', padding: 12, borderRadius: 8, border: 'none', background: '#6366f1', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            {submitting ? 'Running Validator Consensus...' : 'Analyze & Store On-Chain'}
          </button>
        </form>

        <div style={{ background: '#111827', padding: 20, borderRadius: 12, border: '1px solid #1f2937' }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>2. Query On-Chain (get_analysis)</h2>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              required
              value={searchTopic}
              onChange={(e) => setSearchTopic(e.target.value)}
              placeholder="Enter topic name..."
              style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #374151', background: '#0b0f19', color: '#fff' }}
            />
            <button
              disabled={reading}
              type="submit"
              style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#334155', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
            >
              {reading ? '...' : 'Fetch'}
            </button>
          </form>

          {analysis && (
            <div style={{ background: '#0b0f19', padding: 14, borderRadius: 8, border: '1px solid #1f2937' }}>
              {analysis.error ? (
