import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  QrCode,
  Sparkles,
  GitBranch,
  Play,
  Pause,
  Plus,
  Mic,
  Volume2,
  ExternalLink,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Receipt,
  FileSpreadsheet,
  Camera,
  StopCircle,
  AlertTriangle,
  ArrowRight,
  MessageSquare,
  History,
  Info,
  Bell,
  Search,
  Wallet,
  PieChart,
  Store,
  Shield,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  X,
  CreditCard,
  Coins,
  Send,
  LogOut,
  TrendingUp,
  Landmark,
  Building2,
  Tractor,
  Sprout,
  Smartphone,
  RefreshCw,
  Check,
  UserCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DatabaseState,
  FarmerCategory,
  QRRecord,
  SupportedLanguage,
  UserRole,
  FinancialTransaction,
  RagScheme,
} from '../lib/types';

const FARMER_CATEGORIES: FarmerCategory[] = [
  'Agriculture',
  'Poultry',
  'Fisheries',
  'Sericulture',
  'Horticulture',
  'Dairy',
  'Cattle Rearing',
];

interface SimulatedSms {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
  type: 'DEBIT' | 'CREDIT';
  amount: number;
  synced: boolean;
}

export default function App() {
  const [state, setState] = useState<DatabaseState | null>(null);

  // Authentication / Role selection
  // 'FARMER' (Beneficiary) | 'MERCHANT' (POS Terminal) | 'ADMIN' (Audit) | null (Login screen)
  const [activeRole, setActiveRole] = useState<UserRole | null>('FARMER');

  // Login form state
  const [loginName, setLoginName] = useState('Ramesh Gowda');
  const [loginPhone, setLoginPhone] = useState('+91 98450 11223');
  const [loginCategory, setLoginCategory] = useState<FarmerCategory>('Agriculture');
  const [loginLanguage, setLoginLanguage] = useState<SupportedLanguage>('en');

  // Beneficiary sub-tabs: 'wallet' (Home) | 'piggy' (Savings & Investments) | 'messages' (Google Messages SMS) | 'schemes' (RAG & Grants)
  const [beneficiaryTab, setBeneficiaryTab] = useState<'wallet' | 'piggy' | 'messages' | 'schemes'>('wallet');

  // Modals
  const [selectedQrModal, setSelectedQrModal] = useState<QRRecord | null>(null);
  const [showLogSpendModal, setShowLogSpendModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  // Demo DBT simulation
  const [demoSimRunning, setDemoSimRunning] = useState(false);

  // Manual UPI Expense Form
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Seeds & Fertilizers');
  const [expenseApp, setExpenseApp] = useState<'PhonePe' | 'GPay' | 'Paytm'>('PhonePe');
  const [roundupToast, setRoundupToast] = useState<string | null>(null);

  // Investment Allocation State
  const [investFund, setInvestFund] = useState<'soilHealth' | 'machineryLease' | 'goldBonds' | 'corpFunds'>('goldBonds');
  const [investAmount, setInvestAmount] = useState('200');
  const [investYears, setInvestYears] = useState<number>(3);
  const [investSuccessMsg, setInvestSuccessMsg] = useState<string | null>(null);
  const [submittingInvest, setSubmittingInvest] = useState(false);

  // Google Messages Simulated SMS Feed
  const [simulatedMessages, setSimulatedMessages] = useState<SimulatedSms[]>([
    {
      id: 'sms-1',
      sender: 'VM-PhonePe',
      text: 'Rs 488.00 debited from A/c XX4910 via PhonePe UPI to Cauvery Agro Seeds on 15-Oct-26. UTR: 884920194.',
      timestamp: 'Today, 2:15 PM',
      type: 'DEBIT',
      amount: 488,
      synced: true,
    },
    {
      id: 'sms-2',
      sender: 'VK-SBIINB',
      text: 'A/c *1234 credited with Rs 2,000.00 for DBT PM-KISAN installment on 15-Oct-26. Ref #DBT-99201.',
      timestamp: 'Today, 10:30 AM',
      type: 'CREDIT',
      amount: 2000,
      synced: false,
    },
    {
      id: 'sms-3',
      sender: 'AX-GooglePay',
      text: 'Paid Rs 243.00 to Kisan Diesel Pump via Google Pay UPI on 15-Oct-26.',
      timestamp: 'Yesterday, 6:45 PM',
      type: 'DEBIT',
      amount: 243,
      synced: true,
    },
    {
      id: 'sms-4',
      sender: 'BP-Paytm',
      text: 'Rs 342.00 paid to Mandi Market Store using Paytm UPI on 14-Oct-26. Auto round-up eligible.',
      timestamp: '14 Oct, 4:12 PM',
      type: 'DEBIT',
      amount: 342,
      synced: false,
    },
  ]);
  const [customSmsText, setCustomSmsText] = useState('');

  // Visual Log: Audit Trail of Parsed SMS Transactions
  const [parsedSmsAudit, setParsedSmsAudit] = useState<{
    id: string;
    sender: string;
    rawText: string;
    amount: number;
    roundupSaved: number;
    syncedAt: string;
    type: 'DEBIT' | 'CREDIT';
  }[]>([
    {
      id: 'audit-1',
      sender: 'VM-PhonePe',
      rawText: 'Rs 488.00 debited from A/c XX4910 via PhonePe UPI to Cauvery Agro Seeds',
      amount: 488,
      roundupSaved: 2,
      syncedAt: '15 Oct 2026, 02:15 PM',
      type: 'DEBIT',
    },
    {
      id: 'audit-2',
      sender: 'AX-GooglePay',
      rawText: 'Paid Rs 243.00 to Kisan Diesel Pump via Google Pay UPI',
      amount: 243,
      roundupSaved: 7,
      syncedAt: '15 Oct 2026, 11:30 AM',
      type: 'DEBIT',
    },
  ]);

  // Visual Log Filter & Search State
  const [smsAuditFilter, setSmsAuditFilter] = useState<'ALL' | 'DEBIT' | 'CREDIT'>('ALL');
  const [smsSearchQuery, setSmsSearchQuery] = useState('');
  const [syncingAllSms, setSyncingAllSms] = useState(false);
  const [activeFlowStep, setActiveFlowStep] = useState<number>(3);
  const [visualChartMode, setVisualChartMode] = useState<'subsidy' | 'investments' | 'categories'>('subsidy');

  // AI & Voice Assistant State
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState<{
    answer: string;
    flowchartSteps?: { step: number; label: string; amount: number; desc: string }[];
    chartBreakdown?: { label: string; value: number; percent: number; color: string }[];
    citations: { title: string; url: string; lastVerified: string }[];
    engine: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // ArthaAI_RAG State (myScheme Official Indian Government Dataset)
  const [ragSchemes, setRagSchemes] = useState<RagScheme[]>([]);
  const [ragLoading, setRagLoading] = useState(false);
  const [ragSearchQuery, setRagSearchQuery] = useState('irrigation borewell');
  const [ragSelectedState, setRagSelectedState] = useState('Karnataka');
  const [ragSelectedCategory, setRagSelectedCategory] = useState<string>('All');
  const [ragExpandedSchemeId, setRagExpandedSchemeId] = useState<string | null>(null);

  const fetchRagSchemes = async (q = ragSearchQuery, st = ragSelectedState, cat = ragSelectedCategory) => {
    setRagLoading(true);
    try {
      const res = await fetch('/api/v1/rag/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          state: st === 'All' ? 'India' : st,
          category: cat === 'All' ? undefined : cat,
          limit: 10,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setRagSchemes(data.schemes || []);
      }
    } catch (err) {
      console.error('Failed to search RAG schemes:', err);
    } finally {
      setRagLoading(false);
    }
  };

  useEffect(() => {
    fetchRagSchemes(ragSearchQuery, ragSelectedState, ragSelectedCategory);
  }, [ragSelectedState, ragSelectedCategory]);

  // Merchant Scanner State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualToken, setManualToken] = useState('');
  const [verifiedData, setVerifiedData] = useState<any | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [deductRupees, setDeductRupees] = useState('');
  const [itemDesc, setItemDesc] = useState('Urea & Potash Fertilizer (10 Bags)');
  const [deductionResult, setDeductionResult] = useState<any | null>(null);
  const [submittingDeduction, setSubmittingDeduction] = useState(false);
  const scannerRef = useRef<any>(null);

  // Fetch full state from backend
  const fetchState = async () => {
    try {
      const res = await fetch('/api/v1/state', { cache: 'no-store' });
      if (res.ok) {
        const data: DatabaseState = await res.json();
        setState(data);
        if (selectedQrModal) {
          const updated = data.qrRecords.find((q) => q.id === selectedQrModal.id);
          if (updated) setSelectedQrModal(updated);
        }
      }
    } catch (err) {
      console.error('Failed to sync state:', err);
    }
  };

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 2500);
    return () => clearInterval(interval);
  }, [selectedQrModal?.id]);

  // Demo auto-DBT credit generator (12s interval when toggled)
  useEffect(() => {
    if (!demoSimRunning) return;
    const simTimer = setInterval(async () => {
      try {
        await fetch('/api/v1/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'SIMULATE_DBT_CREDIT', isDemo: true }),
        });
        fetchState();
      } catch (err) {
        console.error('Sim error:', err);
      }
    }, 12000);
    return () => clearInterval(simTimer);
  }, [demoSimRunning]);

  useEffect(() => {
    return () => {
      stopCameraScanner();
    };
  }, [activeRole]);

  const handleLoginSubmit = async (e: React.FormEvent, role: UserRole) => {
    e.preventDefault();
    setActiveRole(role);
    await fetch('/api/v1/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPDATE_PROFILE',
        name: loginName,
        phone: loginPhone,
        farmerCategory: loginCategory,
        language: loginLanguage,
        role,
      }),
    });
    fetchState();
  };

  const handleCategoryChange = async (cat: FarmerCategory) => {
    await fetch('/api/v1/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE_PROFILE', farmerCategory: cat }),
    });
    fetchState();
  };

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    await fetch('/api/v1/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'UPDATE_PROFILE', language: lang }),
    });
    fetchState();
  };

  const triggerManualDemoCredit = async () => {
    await fetch('/api/v1/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SIMULATE_DBT_CREDIT', isDemo: true }),
    });
    fetchState();
  };

  const handleAddManualExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseAmount) return;
    const res = await fetch('/api/v1/transactions/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amountRupees: Number(expenseAmount),
        category: expenseCategory,
        sourceApp: expenseApp,
        description: `${expenseCategory} via ${expenseApp}`,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setExpenseAmount('');
      setShowLogSpendModal(false);
      setRoundupToast(
        `Spent ₹${data.roundupSummary.originalRupees} → Rounded to ₹${data.roundupSummary.roundedToRupees} → ₹${data.roundupSummary.savedRupees} saved to Piggy Bank!`
      );
      setTimeout(() => setRoundupToast(null), 5000);
      fetchState();
    }
  };

  // Google Messages Parse & Ingest function
  const handleParseAndSyncSms = async (msgId: string, text: string) => {
    try {
      const res = await fetch('/api/v1/transactions/sms-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smsText: text }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSimulatedMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, synced: true } : m))
        );

        // Record into Visual Audit Trail
        const amountMatch = text.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
        const numeric = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;
        const isCredit = /credited|received|deposit|dbt|subsidy/i.test(text);
        const rounded = Math.ceil(numeric / 10) * 10;
        const saved = isCredit ? 0 : Math.round(rounded - numeric);
        const foundMsg = simulatedMessages.find((m) => m.id === msgId);
        const sender = foundMsg ? foundMsg.sender : 'VM-UPIALERT';

        setParsedSmsAudit((prev) => [
          {
            id: `audit-${Date.now()}`,
            sender,
            rawText: text,
            amount: numeric,
            roundupSaved: saved,
            syncedAt: new Date().toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            }),
            type: isCredit ? 'CREDIT' : 'DEBIT',
          },
          ...prev,
        ]);

        setRoundupToast(data.message);
        setTimeout(() => setRoundupToast(null), 5000);
        fetchState();
      }
    } catch (err) {
      console.error('Error syncing SMS:', err);
    }
  };

  // Batch Sync All Pending SMS Messages into Ledger & Visual Audit Log
  const handleSyncAllPendingSms = async () => {
    const pending = simulatedMessages.filter((m) => !m.synced);
    if (pending.length === 0) {
      setRoundupToast('All simulated SMS messages are already synced to the ledger.');
      setTimeout(() => setRoundupToast(null), 3000);
      return;
    }
    setSyncingAllSms(true);
    let newlySavedRupees = 0;
    try {
      for (const msg of pending) {
        const res = await fetch('/api/v1/transactions/sms-parse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ smsText: msg.text }),
        });
        if (res.ok) {
          const amountMatch = msg.text.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
          const numeric = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;
          const isCredit = /credited|received|deposit|dbt|subsidy/i.test(msg.text);
          const rounded = Math.ceil(numeric / 10) * 10;
          const saved = isCredit ? 0 : Math.round(rounded - numeric);
          newlySavedRupees += saved;

          setParsedSmsAudit((prev) => [
            {
              id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              sender: msg.sender,
              rawText: msg.text,
              amount: numeric,
              roundupSaved: saved,
              syncedAt: new Date().toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }),
              type: isCredit ? 'CREDIT' : 'DEBIT',
            },
            ...prev,
          ]);
        }
      }
      setSimulatedMessages((prev) => prev.map((m) => ({ ...m, synced: true })));
      setRoundupToast(`Synced ${pending.length} SMS transactions! +₹${newlySavedRupees} added to Piggy Bank Locker.`);
      setTimeout(() => setRoundupToast(null), 5000);
      fetchState();
    } catch (err) {
      console.error('Batch sync error:', err);
    } finally {
      setSyncingAllSms(false);
    }
  };

  const handleCreateCustomSms = (type: 'DEBIT' | 'CREDIT') => {
    if (!customSmsText.trim()) return;
    const newMsg: SimulatedSms = {
      id: `sms-${Date.now()}`,
      sender: type === 'CREDIT' ? 'VK-GOVTDBT' : 'VM-UPIALERT',
      text: customSmsText,
      timestamp: 'Just now',
      type,
      amount: 100,
      synced: false,
    };
    setSimulatedMessages((prev) => [newMsg, ...prev]);
    setCustomSmsText('');
  };

  // Investment Allocation Handler
  const handleConfirmInvestment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(investAmount);
    if (!amount || amount <= 0) return;
    setSubmittingInvest(true);
    try {
      const res = await fetch('/api/v1/savings/invest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fundCategory: investFund,
          amountRupees: amount,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setInvestSuccessMsg(
          `Successfully allocated ₹${amount} from Piggy Bank into ${fundDetails[investFund].name}!`
        );
        setTimeout(() => {
          setInvestSuccessMsg(null);
          setShowInvestModal(false);
        }, 2500);
        fetchState();
      }
    } finally {
      setSubmittingInvest(false);
    }
  };

  // AI Assistant Functions
  const askAiCoach = async (customPrompt?: string) => {
    const q = customPrompt ?? aiQuery;
    if (!q.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/v1/assistant/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          language: state?.profile.language || 'en',
          state: ragSelectedState || 'Karnataka',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiResponse(data);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const startPushToTalk = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Web Speech API is not supported in this browser. Please type your query.');
      return;
    }

    const recognition = new SpeechRecognition();
    const langMap: Record<SupportedLanguage, string> = {
      en: 'en-IN',
      hi: 'hi-IN',
      kn: 'kn-IN',
      te: 'te-IN',
      ta: 'ta-IN',
    };

    recognition.lang = langMap[state?.profile.language || 'en'];
    recognition.interimResults = false;
    setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setAiQuery(transcript);
      setIsListening(false);
      askAiCoach(transcript);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const speakResponse = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  // Merchant Camera Functions
  const startCameraScanner = async () => {
    setCameraError(null);
    setVerifyError(null);
    setDeductionResult(null);
    setCameraActive(true);

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('merchant-camera-feed');
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText: string) => {
          await stopCameraScanner();
          await verifyScannedToken(decodedText);
        },
        () => {}
      );
    } catch (err: any) {
      setCameraActive(false);
      setCameraError(
        err?.message ||
          'Camera permission denied or camera device busy. Use the Quick-Select Active QR buttons below.'
      );
    }
  };

  const stopCameraScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch {}
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  const verifyScannedToken = async (payload: string) => {
    setVerifyError(null);
    setVerifiedData(null);
    setDeductionResult(null);
    setManualToken(payload);

    const res = await fetch('/api/v1/qr/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scannedPayload: payload }),
    });

    const data = await res.json();
    if (!res.ok || !data.valid) {
      setVerifyError(data.error || `QR is ${data?.qr?.status || 'INVALID'}`);
      if (data.qr) setVerifiedData(data.qr);
      return;
    }
    setVerifiedData(data.qr);
  };

  const handleConfirmDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedData || !deductRupees) return;
    setSubmittingDeduction(true);
    setVerifyError(null);

    try {
      const idempotencyKey = `idem-${verifiedData.id}-${Date.now()}`;
      const res = await fetch('/api/v1/merchant/deductions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opaqueToken: verifiedData.opaqueToken,
          amountRupees: Number(deductRupees),
          itemDescription: itemDesc,
          merchantName: 'Cauvery Raitha Kendra (Bellur POS)',
          idempotencyKey,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setVerifyError(data.error || 'Deduction failed');
      } else {
        setDeductionResult(data);
        setVerifiedData(null);
        setDeductRupees('');
        fetchState();
      }
    } finally {
      setSubmittingDeduction(false);
    }
  };

  const exportAdminCsv = () => {
    if (!state) return;
    const headers = 'ID,ConsumedQR,ChildQR,Merchant,DeductedRupees,RemainingRupees,Timestamp\n';
    const rows = state.utilizationLedger
      .map(
        (u) =>
          `${u.id},${u.consumedQrId},${u.generatedChildQrId || 'NONE'},"${u.merchantName}",${
            u.amountDeductedPaise / 100
          },${u.remainingAfterPaise / 100},${u.createdAt}`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arthaai-utilization-audit-${Date.now()}.csv`;
    a.click();
  };

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FD] text-[#425850]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-3 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-semibold text-neutral-600">Connecting to ArthaAI Ledger...</p>
        </div>
      </div>
    );
  }

  // Calculated ledger metrics
  const totalInitialRupees = state.allocations.reduce((s, a) => s + a.initialAmountPaise, 0) / 100;
  const totalRemainingRupees = state.allocations.reduce((s, a) => s + a.remainingAmountPaise, 0) / 100;
  const totalUtilizedRupees = totalInitialRupees - totalRemainingRupees;
  const utilizationPercent =
    totalInitialRupees > 0 ? Math.round((totalUtilizedRupees / totalInitialRupees) * 100) : 0;
  const remainingPercent = 100 - utilizationPercent;
  const totalRoundupRupees = state.transactions.reduce((s, t) => s + t.roundupSavedPaise, 0) / 100;
  const activeQrs = state.qrRecords.filter((q) => q.status === 'ACTIVE');
  const appOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  // Portfolio balances
  const pSoil = (state.portfolio?.soilHealthPaise || 0) / 100;
  const pMach = (state.portfolio?.machineryLeasePaise || 0) / 100;
  const pGold = (state.portfolio?.goldBondsPaise || 0) / 100;
  const pCorp = (state.portfolio?.corpFundsPaise || 0) / 100;
  const totalInvestedRupees = pSoil + pMach + pGold + pCorp;

  // Investment fund specifications and compounding rates
  const fundDetails = {
    soilHealth: {
      name: 'Soil Health & Bio-Input Fund',
      rate: 0.085,
      rateLabel: '8.5% p.a.',
      risk: 'Low Risk',
      icon: Sprout,
      desc: 'Revolving fund for organic nutrients, vermicompost units, and green manure pools.',
    },
    machineryLease: {
      name: 'Machinery Lease & Custom Hire',
      rate: 0.092,
      rateLabel: '9.2% p.a.',
      risk: 'Moderate Risk',
      icon: Tractor,
      desc: 'Shares in community tractor, rotavator, and drone spray rental hubs.',
    },
    goldBonds: {
      name: 'Sovereign Gold Bonds (Govt SGB)',
      rate: 0.114,
      rateLabel: '11.4% p.a. (Historical + 2.5% RBI Coupon)',
      risk: 'Zero Default Risk',
      icon: Landmark,
      desc: 'Government backed securities indexed to gold price with semi-annual sovereign interest.',
    },
    corpFunds: {
      name: 'Rural Infrastructure Corp Bonds',
      rate: 0.078,
      rateLabel: '7.8% p.a.',
      risk: 'Low-Medium Risk',
      icon: Building2,
      desc: 'Regulated corporate bonds funding post-harvest cold storages and food processing units.',
    },
  };

  // Compound growth calculation
  const currentFund = fundDetails[investFund];
  const calcPrincipal = Number(investAmount) || 0;
  const projectedFutureValue = Math.round(
    calcPrincipal * Math.pow(1 + currentFund.rate, investYears)
  );
  const projectedGain = projectedFutureValue - calcPrincipal;

  const primaryQr = activeQrs[0] || state.qrRecords[0];

  // =========================================================================
  // VIEW 0: LOGIN & OCCUPATION SELECTION (Shown when activeRole === null)
  // =========================================================================
  if (activeRole === null) {
    return (
      <div className="min-h-screen bg-[#F8F9FD] text-[#111827] flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-5xl w-full mx-auto">
          {/* Main Container: 2-column on desktop, stacked on mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Brand & Feature Highlights (Desktop Hero) */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-3">
                <div className="w-14 h-14 rounded-3xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-2xl shadow-card">
                  A
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold text-neutral-900 tracking-tight">ArthaAI</h1>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                    Dual Web & Mobile Platform
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight leading-snug">
                  Subsidy Utilization Tracking & Rural Financial Intelligence
                </h2>
                <p className="text-sm text-neutral-600 mt-2.5 leading-relaxed">
                  Cryptographic Parent-Child QR subsidy lineage, automated UPI SMS micro-savings,
                  and an authentic 2,066-scheme hybrid RAG engine built for India's rural economy.
                </p>
              </div>

              {/* 4 Feature Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
                <div className="p-3.5 rounded-2xl bg-white border border-neutral-200/80 shadow-xs space-y-1">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900">Parent-Child QR Lineage</h4>
                  <p className="text-[11px] text-neutral-500 leading-snug">
                    Zero-PII tamper-proof voucher tokens with offline-first atomic clearance.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-neutral-200/80 shadow-xs space-y-1">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    <Coins className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900">Piggy Bank Locker</h4>
                  <p className="text-[11px] text-neutral-500 leading-snug">
                    Auto ₹10 round-up spare change invested into Sovereign Gold & Rural funds.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-neutral-200/80 shadow-xs space-y-1">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xs">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900">ArthaAI_RAG Engine</h4>
                  <p className="text-[11px] text-neutral-500 leading-snug">
                    Hybrid vector + keyword rank explorer querying 2,066+ official schemes.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-neutral-200/80 shadow-xs space-y-1">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                    <Camera className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900">Merchant POS Camera</h4>
                  <p className="text-[11px] text-neutral-500 leading-snug">
                    Instant hardware camera scanner & immutable government audit lineage.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Portal Role Selection & Login */}
            <div className="lg:col-span-6 w-full">
              <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-neutral-200/80 shadow-soft space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2.5">
                    Select Your Portal Role:
                  </label>
                  <div className="grid grid-cols-3 gap-2 p-1.5 bg-neutral-100 rounded-2xl">
                    <button
                      type="button"
                      onClick={() => setActiveRole('FARMER')}
                      className={`py-2 px-1 text-xs font-bold rounded-xl transition ${
                        activeRole === 'FARMER' ? 'bg-white text-indigo-700 shadow-sm' : 'text-neutral-500'
                      }`}
                    >
                      Beneficiary
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRole('MERCHANT')}
                      className={`py-2 px-1 text-xs font-bold rounded-xl transition ${
                        activeRole === 'MERCHANT' ? 'bg-white text-indigo-700 shadow-sm' : 'text-neutral-500'
                      }`}
                    >
                      Merchant POS
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRole('ADMIN')}
                      className={`py-2 px-1 text-xs font-bold rounded-xl transition ${
                        activeRole === 'ADMIN' ? 'bg-white text-indigo-700 shadow-sm' : 'text-neutral-500'
                      }`}
                    >
                      Admin Audit
                    </button>
                  </div>
                </div>

                {/* Beneficiary Setup Form */}
                <form onSubmit={(e) => handleLoginSubmit(e, 'FARMER')} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Mobile Number</label>
                    <input
                      type="text"
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      placeholder="+91 98450 11223"
                      className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  {/* Occupation selection right at login */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Primary Rural Occupation / Category
                    </label>
                    <select
                      value={loginCategory}
                      onChange={(e) => setLoginCategory(e.target.value as FarmerCategory)}
                      className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {FARMER_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Auto-customizes matched DBT subsidies & RAG guidance
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Language</label>
                    <select
                      value={loginLanguage}
                      onChange={(e) => setLoginLanguage(e.target.value as SupportedLanguage)}
                      className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-sm font-semibold"
                    >
                      <option value="en">English</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="kn">ಕನ್ನಡ (Kannada)</option>
                      <option value="te">తెలుగు (Telugu)</option>
                      <option value="ta">தமிழ் (Tamil)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-sm shadow-card transition active:scale-98"
                  >
                    Enter Beneficiary Portal
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: MERCHANT POS TERMINAL (Completely Separate Panel)
  // =========================================================================
  if (activeRole === 'MERCHANT') {
    return (
      <div className="min-h-screen bg-[#F8F9FD] text-[#111827] flex flex-col font-sans select-none pb-12">
        {/* Merchant Header */}
        <header className="sticky top-0 z-30 bg-[#111827] text-white px-4 sm:px-6 lg:px-8 py-3.5 shadow-md">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center font-bold text-base shadow-sm">
                M
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-bold leading-tight">Cauvery Raitha Kendra</h1>
                <p className="text-xs text-neutral-400 leading-none">Merchant POS Scanner Terminal · Bellur Hub</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                POS Online
              </span>

              <button
                onClick={() => setActiveRole(null)}
                className="text-xs px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-200 font-semibold flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Role</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-6">
          {/* POS Status Banner */}
          <div className="p-4 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
                POS Status
              </span>
              <span className="text-sm font-bold text-neutral-900">Live Camera Verification Ready</span>
            </div>
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
          </div>

          {/* Desktop 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Scanner & Verification */}
            <div className="lg:col-span-7 space-y-5">
              {/* Scanner Card */}
              <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-600" />
                <span>Scan Farmer Subsidy QR</span>
              </h2>

              {!cameraActive ? (
                <button
                  onClick={startCameraScanner}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Start Camera</span>
                </button>
              ) : (
                <button
                  onClick={stopCameraScanner}
                  className="px-3.5 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <StopCircle className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              )}
            </div>

            {/* Camera Viewport */}
            <div
              id="merchant-camera-feed"
              className={`w-full rounded-2xl overflow-hidden border-2 border-dashed border-indigo-400 bg-neutral-50 ${
                cameraActive ? 'min-h-[220px]' : 'h-0 border-0'
              }`}
            />

            {cameraError && (
              <div className="p-3 rounded-2xl bg-amber-50 text-amber-900 text-xs border border-amber-200">
                {cameraError}
              </div>
            )}

            {/* Single Device Quick Select */}
            <div className="pt-2 border-t border-neutral-100 space-y-2">
              <label className="block text-[11px] font-bold uppercase text-neutral-400">
                Quick-Select Active QR (Laptop testing):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {activeQrs.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => verifyScannedToken(q.opaqueToken)}
                    className="text-xs px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 font-semibold transition"
                  >
                    Scan {q.id} (₹{(q.remainingSnapshotPaise / 100).toLocaleString('en-IN')})
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="Paste token or QR ID..."
                  className="flex-1 px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-mono"
                />
                <button
                  onClick={() => verifyScannedToken(manualToken)}
                  className="px-3 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold"
                >
                  Verify
                </button>
              </div>
            </div>
          </div>

          {/* Verification & Deduction Confirmation */}
          {verifyError && (
            <div className="p-4 rounded-2xl bg-red-50 text-red-900 text-xs border border-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Verification Error</p>
                <p>{verifyError}</p>
              </div>
            </div>
          )}

          {verifiedData && verifiedData.status === 'ACTIVE' && (
            <form
              onSubmit={handleConfirmDeduction}
              className="bg-white rounded-3xl p-5 border border-indigo-200 shadow-card space-y-4"
            >
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white font-mono">
                  ACTIVE: {verifiedData.id}
                </span>
                <h4 className="font-bold text-sm text-neutral-900 mt-1">{verifiedData.schemeName}</h4>
                <div className="text-xl font-extrabold text-indigo-700 tabular-nums">
                  Available: ₹{(verifiedData.availableBalancePaise / 100).toLocaleString('en-IN')}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Purchase Amount to Deduct (₹)
                </label>
                <input
                  type="number"
                  max={verifiedData.availableBalancePaise / 100}
                  value={deductRupees}
                  onChange={(e) => setDeductRupees(e.target.value)}
                  placeholder={`Max ₹${verifiedData.availableBalancePaise / 100}`}
                  className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border-2 border-indigo-500 text-lg font-bold tabular-nums focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Item Description / Invoice
                </label>
                <input
                  type="text"
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs"
                  required
                />
              </div>

              {Number(deductRupees) > 0 && (
                <div className="p-3 rounded-xl bg-neutral-50 text-xs space-y-1 border border-neutral-200">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Current QR {verifiedData.id}:</span>
                    <span className="font-bold text-amber-600">Will become INACTIVE</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">New Child QR to Spawn:</span>
                    <span className="font-bold text-emerald-600 tabular-nums">
                      ₹
                      {Math.max(
                        0,
                        verifiedData.availableBalancePaise / 100 - Number(deductRupees)
                      ).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingDeduction}
                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition"
              >
                {submittingDeduction ? 'Processing...' : 'Confirm Deduction & Spawn Child QR'}
              </button>
            </form>
          )}

            </div>

            {/* Right Column: Receipt & Transaction Clearance History */}
            <div className="lg:col-span-5 space-y-5">
              {/* Receipt card */}
              {deductionResult && (
            <div className="p-4 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Deduction Successful & Child QR Spawned!</span>
              </div>
              <div className="text-xs space-y-1 bg-white p-3 rounded-xl border border-emerald-100">
                <div className="flex justify-between">
                  <span>Consumed QR:</span>
                  <span className="font-mono font-bold">{deductionResult.consumedQr?.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amount Deducted:</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    ₹{(deductionResult.receipt?.amountDeductedPaise / 100).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>New Child QR Spawned:</span>
                  <span className="font-bold text-indigo-700 tabular-nums">
                    {deductionResult.newChildQr ? deductionResult.newChildQr.id : 'None (Fully Utilized)'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Merchant Recorded Ledger */}
          <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-soft space-y-3">
            <h3 className="font-bold text-sm text-neutral-900">Merchant Recorded Transactions</h3>
            <div className="divide-y divide-neutral-100 text-xs">
              {state.utilizationLedger.map((row) => (
                <div key={row.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-neutral-900 block">{row.itemDescription}</span>
                    <span className="text-neutral-400 font-mono text-[11px]">{row.consumedQrId}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-700 block tabular-nums">
                      ₹{(row.amountDeductedPaise / 100).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-indigo-600 font-mono">
                      Child: {row.generatedChildQrId || 'Closed'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ADMIN AUDIT CONSOLE (Completely Separate Panel)
  // =========================================================================
  if (activeRole === 'ADMIN') {
    return (
      <div className="min-h-screen bg-[#F8F9FD] text-[#111827] flex flex-col font-sans select-none pb-12">
        <header className="sticky top-0 z-30 bg-[#111827] text-white px-4 sm:px-6 lg:px-8 py-3.5 shadow-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-600 flex items-center justify-center font-bold text-base shadow-sm">
                A
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-bold leading-tight">ArthaAI Audit Console</h1>
                <p className="text-xs text-neutral-400 leading-none">Government & Agency Oversight · Zero-Leakage Ledger</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={exportAdminCsv}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 transition"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={() => setActiveRole(null)}
                className="text-xs px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-200 font-semibold flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Role</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-neutral-900 tracking-tight">Subsidy Lineage Audit</h2>
              <p className="text-xs text-neutral-500">Append-only cryptographic lineage record trail</p>
            </div>
          </div>

          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-soft">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Allocations Tracked</span>
              <div className="text-2xl font-extrabold text-neutral-900 mt-1 tabular-nums">
                ₹{totalInitialRupees.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-soft">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Verified Utilization</span>
              <div className="text-2xl font-extrabold text-indigo-600 mt-1 tabular-nums">
                ₹{totalUtilizedRupees.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-soft">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Active Remaining Balance</span>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                ₹{totalRemainingRupees.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-soft">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Tracked Lineage QRs</span>
              <div className="text-2xl font-extrabold text-purple-600 mt-1 tabular-nums">
                {state.qrRecords.length}
              </div>
            </div>
          </div>

          {/* Responsive Desktop 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (8 cols): Lineage & Clearances */}
            <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-neutral-200/80 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                  <Coins className="w-4 h-4 text-purple-600" />
                  <span>Merchant Utilization Lineage Records</span>
                </h3>
                <span className="text-xs text-neutral-400 font-semibold">
                  {state.utilizationLedger.length} Total Transactions
                </span>
              </div>

              <div className="divide-y divide-neutral-100 text-xs">
                {state.utilizationLedger.length === 0 ? (
                  <p className="py-6 text-center text-neutral-400">No merchant deductions recorded yet.</p>
                ) : (
                  state.utilizationLedger.map((row) => (
                    <div key={row.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900">{row.itemDescription}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold">
                            {row.merchantName}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 font-mono">
                          Consumed: {row.consumedQrId} · Child: {row.generatedChildQrId || 'None'}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="font-extrabold text-emerald-700 text-sm tabular-nums block">
                          -₹{(row.amountDeductedPaise / 100).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-neutral-400">
                          {new Date(row.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right Column (4 cols): Security & Lineage Events */}
            <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-neutral-200/80 shadow-soft space-y-4">
              <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Security & Lineage Events</span>
              </h3>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                {state.auditEvents.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[10px] px-2 py-0.5 rounded bg-neutral-900 text-white">
                        {ev.actorRole}
                      </span>
                      <span className="text-neutral-400 text-[10px]">
                        {new Date(ev.createdAt).toLocaleTimeString('en-IN')}
                      </span>
                    </div>
                    <p className="font-semibold text-neutral-800">{ev.action}</p>
                    <p className="text-neutral-500 text-[11px] leading-snug">{ev.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: BENEFICIARY PORTAL (With Piggy Bank, Google Messages, Schemes)
  // (Merchant is completely removed from this panel!)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F8F9FD] text-[#111827] flex flex-col pb-24 md:pb-12 select-none font-sans">
      {/* Toast notifications */}
      {roundupToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111827] text-white text-xs px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 border border-white/10 animate-fade-in">
          <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{roundupToast}</span>
        </div>
      )}

      {/* TOP HEADER */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5 border-b border-neutral-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-500 text-white flex items-center justify-center font-bold text-base shadow-sm ring-2 ring-white">
                RG
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-indigo-700 tracking-tight">ArthaAI</span>
                <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.2 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  Beneficiary Portal
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-bold text-neutral-900 leading-tight">
                <span>{state.profile.name}</span>
              </h1>
            </div>
          </div>

          {/* DESKTOP NAVIGATION TABS (Visible on md: and up) */}
          <div className="hidden md:flex items-center gap-1 bg-neutral-100/90 p-1 rounded-2xl border border-neutral-200">
            <button
              onClick={() => setBeneficiaryTab('wallet')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                beneficiaryTab === 'wallet'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>Wallet</span>
            </button>

            <button
              onClick={() => setBeneficiaryTab('piggy')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                beneficiaryTab === 'piggy'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Coins className="w-4 h-4" />
              <span>Piggy Bank</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 tabular-nums">
                ₹{totalRoundupRupees}
              </span>
            </button>

            <button
              onClick={() => setBeneficiaryTab('messages')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                beneficiaryTab === 'messages'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>SMS Ingest & Audit</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800">
                {parsedSmsAudit.length}
              </span>
            </button>

            <button
              onClick={() => setBeneficiaryTab('schemes')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                beneficiaryTab === 'schemes'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Schemes & RAG</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800">
                2,066
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Quick "Show QR" button */}
            {primaryQr && (
              <button
                onClick={() => setSelectedQrModal(primaryQr)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs active:scale-95 transition"
                title="Show Active Subsidy QR"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>My QR</span>
              </button>
            )}

            {/* Subdomain Category Switcher */}
            <select
              value={state.profile.farmerCategory}
              onChange={(e) => handleCategoryChange(e.target.value as FarmerCategory)}
              className="bg-white border border-neutral-200 text-neutral-800 text-xs font-semibold px-2 py-1.5 rounded-xl shadow-xs cursor-pointer focus:outline-none"
            >
              {FARMER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Language Selector */}
            <select
              value={state.profile.language}
              onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
              className="bg-white border border-neutral-200 text-neutral-800 text-xs font-semibold px-2 py-1.5 rounded-xl shadow-xs cursor-pointer focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="kn">KN</option>
              <option value="te">TE</option>
              <option value="ta">TA</option>
            </select>

            {/* Switch Role Button */}
            <button
              onClick={() => setActiveRole(null)}
              className="w-8 h-8 rounded-xl bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-900 flex items-center justify-center shadow-xs"
              title="Switch Role or Log Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* BENEFICIARY CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:pb-12 space-y-6">
        {/* ==================== SUB-TAB 1: WALLET (HOME) ==================== */}
        {beneficiaryTab === 'wallet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (7 cols): Hero Balance, Allocations, Recent Transactions */}
              <div className="lg:col-span-7 space-y-6">
                {/* HERO BALANCE CARD */}
                <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#6366F1] via-[#5457EE] to-[#7C3AED] text-white p-6 sm:p-7 shadow-card">
                  <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full border border-white/15 opacity-60" />
                  <div className="pointer-events-none absolute -right-4 -top-4 w-28 h-28 rounded-full border border-white/20 opacity-80" />

                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs uppercase tracking-wider text-white/80 font-medium">
                          Current Subsidy Balance
                        </span>
                        <div className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1 tabular-nums">
                          ₹{totalRemainingRupees.toLocaleString('en-IN')}.00
                        </div>
                      </div>
                      <button
                        onClick={triggerManualDemoCredit}
                        title="Simulate DBT Credit (+₹4,000)"
                        className="w-11 h-11 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white flex items-center justify-center transition shadow-sm active:scale-95"
                      >
                        <Plus className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-white/85 pt-1">
                      <span>{activeQrs.length} Active QR Available</span>
                      <span className="bg-white/20 px-2.5 py-0.5 rounded-full text-[11px] font-medium backdrop-blur-sm">
                        {state.profile.farmerCategory}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        onClick={() => primaryQr && setSelectedQrModal(primaryQr)}
                        className="py-3 px-3.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-98"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>Show Active QR</span>
                      </button>
                      <button
                        onClick={() => setShowLogSpendModal(true)}
                        className="py-3 px-3.5 rounded-2xl bg-white text-[#4F46E5] text-xs font-bold flex items-center justify-center gap-2 transition shadow-sm active:scale-98 hover:bg-white/95"
                      >
                        <ArrowDownLeft className="w-4 h-4 stroke-[2.5]" />
                        <span>Log UPI Spend</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* CLEAN ACTIVE QR ALLOCATION CARDS */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-bold text-neutral-800">Subsidy Allocation Cards</h2>
                    <span className="text-xs text-neutral-400 font-medium">Single Active Token</span>
                  </div>

                  <div className="space-y-3">
                    {activeQrs.map((qr) => (
                      <div
                        key={qr.id}
                        onClick={() => setSelectedQrModal(qr)}
                        className="cursor-pointer p-4 rounded-3xl bg-white border border-neutral-200/80 shadow-soft hover:border-indigo-300 transition flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                            <QrCode className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 uppercase tracking-wide">
                              {qr.parentQrId ? 'Active Child QR' : 'Initial Grant QR'}
                            </span>
                            <h4 className="text-sm font-bold text-neutral-900 truncate mt-0.5">
                              {qr.schemeName}
                            </h4>
                            <p className="text-xs text-neutral-500 font-mono">Token: {qr.id}</p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-base font-extrabold text-neutral-900 block tabular-nums">
                            ₹{(qr.remainingSnapshotPaise / 100).toLocaleString('en-IN')}
                          </span>
                          <span className="text-[11px] text-indigo-600 font-semibold">Tap to Show</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* RECENT TRANSACTIONS */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-bold text-neutral-800">Recent Transactions</h2>
                    <button
                      onClick={() => setBeneficiaryTab('messages')}
                      className="text-xs text-indigo-600 font-semibold hover:underline"
                    >
                      View All SMS
                    </button>
                  </div>

                  <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-soft divide-y divide-neutral-100">
                    {state.transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="py-3 px-1 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xs font-bold shrink-0 ${
                              tx.txType === 'CREDIT'
                                ? 'bg-emerald-100 text-emerald-700'
                                : tx.sourceApp === 'Merchant_QR'
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {tx.sourceApp === 'PhonePe' ? 'P' : tx.sourceApp === 'GPay' ? 'G' : tx.sourceApp === 'Merchant_QR' ? 'QR' : '₹'}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-neutral-900 truncate">
                              {tx.description}
                            </h4>
                            <p className="text-[11px] text-neutral-400">
                              {new Date(tx.observedAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-sm font-extrabold tabular-nums block ${
                              tx.txType === 'CREDIT' ? 'text-emerald-600' : 'text-neutral-900'
                            }`}
                          >
                            {tx.txType === 'CREDIT' ? '+' : '-'}₹{(tx.amountPaise / 100).toLocaleString('en-IN')}
                          </span>
                          {tx.roundupSavedPaise > 0 && (
                            <span className="text-[10px] text-indigo-600 font-semibold">
                              +₹{(tx.roundupSavedPaise / 100).toFixed(0)} saved
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column (5 cols): Live Scannable QR, Quick Services, Utilization Progress */}
              <div className="lg:col-span-5 space-y-6">
                {/* Desktop Scannable QR Card */}
                {primaryQr && (
                  <div className="bg-white rounded-[28px] p-5 sm:p-6 border border-neutral-200/80 shadow-soft text-center space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                        {primaryQr.parentQrId ? 'Child QR' : 'Parent QR'} · ACTIVE
                      </span>
                      <button
                        onClick={() => setSelectedQrModal(primaryQr)}
                        className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        <span>Fullscreen</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    <div>
                      <h3 className="font-bold text-sm text-neutral-900">{primaryQr.schemeName}</h3>
                      <div className="text-2xl font-extrabold text-indigo-600 tabular-nums mt-0.5">
                        ₹{(primaryQr.remainingSnapshotPaise / 100).toLocaleString('en-IN')}.00
                      </div>
                      <p className="text-[11px] text-neutral-400">Available at Cauvery Raitha Kendra POS</p>
                    </div>

                    <div className="bg-neutral-50 p-4 rounded-3xl border border-neutral-200 inline-block mx-auto">
                      <QRCodeSVG
                        value={`${appOrigin}/verify/${primaryQr.opaqueToken}`}
                        size={170}
                        level="M"
                      />
                      <p className="mt-2 text-[10px] font-mono text-neutral-400 truncate max-w-[170px]">
                        {primaryQr.opaqueToken.slice(0, 20)}...
                      </p>
                    </div>

                    <p className="text-[11px] text-neutral-500 leading-snug">
                      Merchant scans this QR code at checkout to deduct fertilizer or seed input costs.
                    </p>
                  </div>
                )}

                {/* QUICK SERVICE 4 TILES */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-bold text-neutral-800">Quick Services</h2>
                    <span className="text-xs text-indigo-600 font-semibold">Rural Tools</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Tile 1: Active QR Card */}
                    <div
                      onClick={() => primaryQr && setSelectedQrModal(primaryQr)}
                      className="cursor-pointer bg-white rounded-3xl p-4 border border-neutral-150 shadow-soft hover:shadow-card transition flex flex-col justify-between h-32 group"
                    >
                      <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition">
                        <QrCode className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs text-neutral-900 leading-snug">Subsidy QR</h3>
                        <p className="text-[11px] text-indigo-600 font-semibold mt-0.5 tabular-nums">
                          ₹{totalRemainingRupees.toLocaleString('en-IN')} ready
                        </p>
                      </div>
                    </div>

                    {/* Tile 2: Piggy Bank Locker & Investments */}
                    <div
                      onClick={() => setBeneficiaryTab('piggy')}
                      className="cursor-pointer bg-white rounded-3xl p-4 border border-neutral-150 shadow-soft hover:shadow-card transition flex flex-col justify-between h-32 group"
                    >
                      <div className="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                        <Coins className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs text-neutral-900 leading-snug">Piggy Bank</h3>
                        <p className="text-[11px] text-emerald-600 font-semibold mt-0.5 tabular-nums">
                          ₹{totalRoundupRupees.toLocaleString('en-IN')} saved
                        </p>
                      </div>
                    </div>

                    {/* Tile 3: Google Messages SMS */}
                    <div
                      onClick={() => setBeneficiaryTab('messages')}
                      className="cursor-pointer bg-white rounded-3xl p-4 border border-neutral-150 shadow-soft hover:shadow-card transition flex flex-col justify-between h-32 group"
                    >
                      <div className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs text-neutral-900 leading-snug">Messages Ingest</h3>
                        <p className="text-[11px] text-neutral-500 mt-0.5">UPI SMS tracker</p>
                      </div>
                    </div>

                    {/* Tile 4: RAG Scheme Guide */}
                    <div
                      onClick={() => setBeneficiaryTab('schemes')}
                      className="cursor-pointer bg-white rounded-3xl p-4 border border-neutral-150 shadow-soft hover:shadow-card transition flex flex-col justify-between h-32 group"
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs text-neutral-900 leading-snug">Schemes & RAG</h3>
                        <p className="text-[11px] text-amber-600 font-semibold mt-0.5">
                          2,066 Official Grants
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Utilization Progress Card */}
                <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-soft space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-neutral-900 uppercase tracking-wide">
                      Subsidy Utilization Status
                    </h3>
                    <span className="text-xs font-bold text-indigo-600 tabular-nums">
                      {utilizationPercent}% Used
                    </span>
                  </div>

                  <div className="w-full bg-neutral-100 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-purple-600 h-3 rounded-full transition-all duration-500"
                      style={{ width: `${utilizationPercent}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                      <span className="text-[10px] text-neutral-400 block font-semibold">Total Granted</span>
                      <span className="font-extrabold text-neutral-900 tabular-nums">
                        ₹{totalInitialRupees.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                      <span className="text-[10px] text-emerald-600 block font-semibold">Remaining Active</span>
                      <span className="font-extrabold text-emerald-700 tabular-nums">
                        ₹{totalRemainingRupees.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 2: PIGGY BANK (SAVINGS LOCKER & INVESTMENTS) ==================== */}
        {beneficiaryTab === 'piggy' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (6 cols): Piggy Hero Card & Round-Off Rules */}
              <div className="lg:col-span-6 space-y-6">
                {/* Piggy Bank Hero Card */}
                <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 text-white p-6 sm:p-7 shadow-card">
                  <div className="pointer-events-none absolute -right-8 -top-8 w-40 h-40 rounded-full border border-white/20" />
                  <div className="space-y-4">
                    <span className="text-xs uppercase tracking-wider text-emerald-200 font-semibold block">
                      Piggy Bank · Virtual Digital Locker
                    </span>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-3xl sm:text-4xl font-extrabold tabular-nums">
                          ₹{totalRoundupRupees.toLocaleString('en-IN')}.00
                        </div>
                        <p className="text-xs text-white/80 mt-1">
                          Accumulated from automated ₹10 UPI transaction round-ups
                        </p>
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-3xl backdrop-blur-md shadow-sm">
                        <Coins className="w-7 h-7 text-white" />
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={() => setShowInvestModal(true)}
                        className="w-full py-3 px-4 rounded-2xl bg-white text-emerald-800 font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 active:scale-98 hover:bg-neutral-50 transition"
                      >
                        <TrendingUp className="w-4 h-4 stroke-[2.5]" />
                        <span>Allocate & Invest Saved Amount</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* How Round-Off Works explanation card */}
                <div className="p-5 rounded-3xl bg-white border border-neutral-200/80 shadow-soft text-xs space-y-3">
                  <h4 className="font-bold text-neutral-900 flex items-center gap-2 text-sm">
                    <Info className="w-4 h-4 text-indigo-600" />
                    <span>How the Piggy Bank Round-Off Works</span>
                  </h4>
                  <p className="text-neutral-600 leading-relaxed">
                    Whenever you spend on groceries, fertilizer, or diesel via PhonePe or GPay, ArthaAI rounds
                    the amount to the next ₹10. For instance, ₹488 spent saves ₹2 into your Piggy Bank locker.
                    Once accumulated, you can invest these savings directly into high-yield government gold bonds
                    or local farming funds.
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
                      <span className="text-[10px] text-neutral-400 block font-semibold">Spend ₹488</span>
                      <span className="font-bold text-emerald-600 tabular-nums">+₹2 Saved</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
                      <span className="text-[10px] text-neutral-400 block font-semibold">Spend ₹243</span>
                      <span className="font-bold text-emerald-600 tabular-nums">+₹7 Saved</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
                      <span className="text-[10px] text-neutral-400 block font-semibold">Spend ₹342</span>
                      <span className="font-bold text-emerald-600 tabular-nums">+₹8 Saved</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column (6 cols): Investment Portfolio & Compounding Growth Calculator */}
              <div className="lg:col-span-6 space-y-6">
                {/* Active Mock Investment Portfolio Breakdown */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-200/80 shadow-soft space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-neutral-900">Your Investment Portfolio</h3>
                      <p className="text-xs text-neutral-500">Allocated from round-off savings</p>
                    </div>
                    <span className="text-xs font-bold text-indigo-600 tabular-nums bg-indigo-50 px-2.5 py-1 rounded-full">
                      ₹{totalInvestedRupees.toLocaleString('en-IN')} Total
                    </span>
                  </div>

                  {/* Fund list */}
                  <div className="space-y-3">
                    {/* 1. Sovereign Gold Bonds */}
                    <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                          <Landmark className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-neutral-900">Govt Sovereign Gold Bonds</h4>
                          <p className="text-[10px] text-emerald-600 font-medium">11.4% p.a. est · Zero Default</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm text-neutral-900 tabular-nums">₹{pGold}</span>
                        <span className="text-[10px] text-neutral-400 block">Allocated</span>
                      </div>
                    </div>

                    {/* 2. Soil Health Fund */}
                    <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <Sprout className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-neutral-900">Soil Health & Bio-Inputs</h4>
                          <p className="text-[10px] text-emerald-600 font-medium">8.5% p.a. est · Low Risk</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm text-neutral-900 tabular-nums">₹{pSoil}</span>
                        <span className="text-[10px] text-neutral-400 block">Allocated</span>
                      </div>
                    </div>

                    {/* 3. Machinery Lease */}
                    <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                          <Tractor className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-neutral-900">Machinery Lease Pool</h4>
                          <p className="text-[10px] text-emerald-600 font-medium">9.2% p.a. est · Mod Risk</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm text-neutral-900 tabular-nums">₹{pMach}</span>
                        <span className="text-[10px] text-neutral-400 block">Allocated</span>
                      </div>
                    </div>

                    {/* 4. Rural Infra Corporate Fund */}
                    <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-neutral-900">Rural Infra Corp Fund</h4>
                          <p className="text-[10px] text-emerald-600 font-medium">7.8% p.a. est · Low-Med</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm text-neutral-900 tabular-nums">₹{pCorp}</span>
                        <span className="text-[10px] text-neutral-400 block">Allocated</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 3: GOOGLE MESSAGES SIMULATOR ==================== */}
        {beneficiaryTab === 'messages' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (5 cols): Google Messages Phone Feed & Simulators */}
              <div className="lg:col-span-5 space-y-6">
                {/* Google Messages Header & Quick Actions */}
                <div className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-soft space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
                    G
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-neutral-900 leading-tight">Google Messages</h2>
                    <span className="text-[11px] text-neutral-400">SMS Transaction & Round-Up Ingestion</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-100 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                    Consent Active
                  </span>
                </div>
              </div>

              <p className="text-xs text-neutral-600 leading-relaxed">
                Automatically extracts debits, credits, and merchant UPI payments from incoming SMS. Every spend is
                rounded to the nearest ₹10 and routed straight to your <strong>Piggy Bank Locker</strong>.
              </p>

              {/* Batch Sync All Button */}
              <div className="pt-1 flex items-center justify-between border-t border-neutral-100">
                <span className="text-[11px] text-neutral-500 font-medium">
                  {simulatedMessages.filter((m) => !m.synced).length} unsynced SMS in thread
                </span>
                <button
                  onClick={handleSyncAllPendingSms}
                  disabled={syncingAllSms || simulatedMessages.filter((m) => !m.synced).length === 0}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-bold shadow-xs active:scale-95 transition flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingAllSms ? 'animate-spin' : ''}`} />
                  <span>{syncingAllSms ? 'Syncing...' : 'Sync All Pending SMS'}</span>
                </button>
              </div>
            </div>

            {/* Quick Simulate Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider px-1">
                Simulate Incoming Transaction SMS:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    handleParseAndSyncSms(
                      `sms-${Date.now()}`,
                      `Rs 488.00 debited from A/c XX4910 via PhonePe UPI to Cauvery Agro Seeds on ${new Date().toLocaleDateString('en-IN')}.`
                    )
                  }
                  className="text-left p-2.5 rounded-2xl bg-white border border-neutral-200 hover:border-indigo-400 shadow-xs transition group"
                >
                  <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">PhonePe</span>
                  <p className="font-bold text-xs text-neutral-900 mt-1">₹488 Seeds Spend</p>
                  <p className="text-[10px] text-emerald-600 font-semibold">+₹2 saved to Piggy Locker</p>
                </button>

                <button
                  onClick={() =>
                    handleParseAndSyncSms(
                      `sms-${Date.now()}`,
                      `Paid Rs 243.00 to Kisan Diesel Pump via Google Pay UPI on ${new Date().toLocaleDateString('en-IN')}.`
                    )
                  }
                  className="text-left p-2.5 rounded-2xl bg-white border border-neutral-200 hover:border-indigo-400 shadow-xs transition group"
                >
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">Google Pay</span>
                  <p className="font-bold text-xs text-neutral-900 mt-1">₹243 Diesel Spend</p>
                  <p className="text-[10px] text-emerald-600 font-semibold">+₹7 saved to Piggy Locker</p>
                </button>

                <button
                  onClick={() =>
                    handleParseAndSyncSms(
                      `sms-${Date.now()}`,
                      `Rs 342.00 paid to Mandi Market Store using Paytm UPI on ${new Date().toLocaleDateString('en-IN')}.`
                    )
                  }
                  className="text-left p-2.5 rounded-2xl bg-white border border-neutral-200 hover:border-indigo-400 shadow-xs transition group"
                >
                  <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded">Paytm</span>
                  <p className="font-bold text-xs text-neutral-900 mt-1">₹342 Mandi Groceries</p>
                  <p className="text-[10px] text-emerald-600 font-semibold">+₹8 saved to Piggy Locker</p>
                </button>

                <button
                  onClick={() =>
                    handleParseAndSyncSms(
                      `sms-${Date.now()}`,
                      `A/c *1234 credited with Rs 4,000.00 for DBT Fertilizer Subsidy on ${new Date().toLocaleDateString('en-IN')}.`
                    )
                  }
                  className="text-left p-2.5 rounded-2xl bg-white border border-neutral-200 hover:border-emerald-400 shadow-xs transition group"
                >
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">Govt Treasury</span>
                  <p className="font-bold text-xs text-neutral-900 mt-1">₹4,000 DBT Credit</p>
                  <p className="text-[10px] text-indigo-600 font-semibold">Active Grant QR Created</p>
                </button>
              </div>
            </div>

            {/* Custom SMS Simulator Input */}
            <div className="bg-white rounded-3xl p-3.5 border border-neutral-200 shadow-soft space-y-2.5">
              <span className="text-[11px] font-bold text-neutral-700 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                <span>Custom SMS Test Simulator</span>
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSmsText}
                  onChange={(e) => setCustomSmsText(e.target.value)}
                  placeholder="e.g., Rs 594 debited via UPI to Green Agri Store..."
                  className="flex-1 px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => handleCreateCustomSms('DEBIT')}
                  disabled={!customSmsText.trim()}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-bold transition shadow-xs"
                >
                  Post SMS
                </button>
              </div>
            </div>

            {/* SMS Message Thread Feed */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-bold text-neutral-900">Incoming Message Feed</h3>
                <span className="text-xs text-neutral-400 font-medium">{simulatedMessages.length} Messages</span>
              </div>

              {simulatedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-white rounded-3xl p-4 border border-neutral-200/80 shadow-soft space-y-2.5 hover:border-neutral-300 transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl bg-neutral-100 flex items-center justify-center font-bold text-[11px] text-neutral-700">
                        {msg.sender.slice(0, 2)}
                      </div>
                      <span className="font-bold text-xs text-neutral-900">{msg.sender}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          msg.type === 'CREDIT' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {msg.type === 'CREDIT' ? 'DBT INFLOW' : 'EXPENSE OUTFLOW'}
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-400">{msg.timestamp}</span>
                  </div>

                  {/* SMS Message Bubble */}
                  <div className="p-3 rounded-2xl bg-neutral-50 text-xs text-neutral-800 leading-relaxed font-sans border border-neutral-150">
                    {msg.text}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-neutral-500 font-medium">
                      {msg.type === 'DEBIT' ? 'Auto Round-Up Eligible (₹10)' : 'Direct Benefit Subsidy'}
                    </span>

                    {msg.synced ? (
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-xl">
                        <Check className="w-3.5 h-3.5" /> Synced to Ledger
                      </span>
                    ) : (
                      <button
                        onClick={() => handleParseAndSyncSms(msg.id, msg.text)}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs active:scale-95 transition flex items-center gap-1"
                      >
                        <span>Parse & Sync</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (7 cols): Visual Log Audit Trail & Analytics */}
          <div className="lg:col-span-7 space-y-6">
            {/* ========================================================================= */}
            {/* VISUAL LOG SECTION: AUDIT TRAIL OF PREVIOUSLY PARSED SMS TRANSACTIONS   */}
            {/* ========================================================================= */}
            <div className="bg-white rounded-3xl p-5 border border-neutral-200 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-blue-600" />
                    <span>Visual Audit Trail of Parsed SMS Transactions</span>
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Date-stamped ledger synchronization log showing exact round-up spare change saved
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                  {parsedSmsAudit.length} Synced
                </span>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-2xl bg-blue-50/70 border border-blue-100">
                  <span className="text-[10px] text-blue-700 font-bold block uppercase tracking-wide">SMS Ingested</span>
                  <span className="text-base font-extrabold text-blue-900 tabular-nums">{parsedSmsAudit.length}</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                  <span className="text-[10px] text-emerald-700 font-bold block uppercase tracking-wide">Round-up Saved</span>
                  <span className="text-base font-extrabold text-emerald-900 tabular-nums">
                    +₹{parsedSmsAudit.reduce((acc, a) => acc + a.roundupSaved, 0)}.00
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <span className="text-[10px] text-indigo-700 font-bold block uppercase tracking-wide">Ledger Status</span>
                  <span className="text-xs font-extrabold text-indigo-900 block mt-0.5">100% Immutable</span>
                </div>
              </div>

              {/* Search & Filter Controls */}
              <div className="space-y-2 pt-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={smsSearchQuery}
                    onChange={(e) => setSmsSearchQuery(e.target.value)}
                    placeholder="Search synced logs by merchant, bank or amount..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {smsSearchQuery && (
                    <button
                      onClick={() => setSmsSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-1.5 text-xs font-semibold">
                  <button
                    onClick={() => setSmsAuditFilter('ALL')}
                    className={`px-3 py-1 rounded-xl transition ${
                      smsAuditFilter === 'ALL'
                        ? 'bg-neutral-900 text-white'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    All ({parsedSmsAudit.length})
                  </button>
                  <button
                    onClick={() => setSmsAuditFilter('DEBIT')}
                    className={`px-3 py-1 rounded-xl transition ${
                      smsAuditFilter === 'DEBIT'
                        ? 'bg-purple-600 text-white'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    Debits & Round-ups ({parsedSmsAudit.filter((a) => a.type === 'DEBIT').length})
                  </button>
                  <button
                    onClick={() => setSmsAuditFilter('CREDIT')}
                    className={`px-3 py-1 rounded-xl transition ${
                      smsAuditFilter === 'CREDIT'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    DBT Grants ({parsedSmsAudit.filter((a) => a.type === 'CREDIT').length})
                  </button>
                </div>
              </div>

              {/* Visual Audit Trail Cards */}
              <div className="space-y-3 pt-1">
                {parsedSmsAudit
                  .filter((log) => {
                    if (smsAuditFilter === 'DEBIT') return log.type === 'DEBIT';
                    if (smsAuditFilter === 'CREDIT') return log.type === 'CREDIT';
                    return true;
                  })
                  .filter((log) => {
                    if (!smsSearchQuery.trim()) return true;
                    const q = smsSearchQuery.toLowerCase();
                    return (
                      log.sender.toLowerCase().includes(q) ||
                      log.rawText.toLowerCase().includes(q) ||
                      log.amount.toString().includes(q)
                    );
                  })
                  .map((log) => {
                    const roundedTarget = Math.ceil(log.amount / 10) * 10;
                    return (
                      <div
                        key={log.id}
                        className="p-3.5 rounded-2xl bg-neutral-50/90 border border-neutral-200/90 shadow-xs space-y-2 hover:border-blue-300 transition"
                      >
                        {/* Top Row: Sender, Sync Date & Time, Sync Status */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-bold text-[10px] px-2 py-0.5 rounded-md ${
                                log.sender.includes('PhonePe')
                                  ? 'bg-purple-600 text-white'
                                  : log.sender.includes('Google') || log.sender.includes('AX')
                                  ? 'bg-blue-600 text-white'
                                  : log.sender.includes('Paytm')
                                  ? 'bg-sky-500 text-white'
                                  : 'bg-neutral-800 text-white'
                              } font-mono`}
                            >
                              {log.sender}
                            </span>
                            <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 text-neutral-400" />
                              <span>{log.syncedAt}</span>
                            </span>
                          </div>

                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Verified
                          </span>
                        </div>

                        {/* Raw SMS Snippet */}
                        <p className="text-[11px] text-neutral-700 font-sans leading-snug bg-white/90 p-2.5 rounded-xl border border-neutral-150 italic">
                          "{log.rawText}"
                        </p>

                        {/* Financial Math & Exact Round-Up Saved */}
                        <div className="pt-1 flex items-center justify-between border-t border-neutral-200/70 text-xs">
                          <div>
                            <span className="text-[10px] text-neutral-500 block">Transaction Amount</span>
                            <span className="font-extrabold text-neutral-900 tabular-nums">
                              ₹{log.amount.toLocaleString('en-IN')}.00
                            </span>
                          </div>

                          {log.type === 'DEBIT' ? (
                            <div className="text-right">
                              <span className="text-[10px] text-neutral-500 block">
                                Round-off: ₹{log.amount} → ₹{roundedTarget}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-extrabold text-[11px] shadow-xs tabular-nums">
                                <Coins className="w-3 h-3" />
                                <span>+₹{log.roundupSaved}.00 Saved to Locker</span>
                              </span>
                            </div>
                          ) : (
                            <div className="text-right">
                              <span className="text-[10px] text-neutral-500 block">DBT Grant Allocation</span>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white font-extrabold text-[11px] shadow-xs">
                                <QrCode className="w-3 h-3" />
                                <span>Active QR Ingested</span>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* ========================================================================= */}
            {/* ARTHAAI TRANSACTION VISUAL FLOW & PORTFOLIO BREAKDOWN (Point-Wise & Visual)*/}
            {/* ========================================================================= */}
            <div className="bg-white rounded-3xl p-5 border border-indigo-100 shadow-soft space-y-4">
              <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>ArthaAI Visual Flow & Portfolio Breakdown</span>
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Point-wise financial intelligence, transaction flowchart, and asset donut chart
                  </p>
                </div>
                <button
                  onClick={() =>
                    speakResponse(
                      `Usable subsidy balance is ₹${totalRemainingRupees.toLocaleString('en-IN')}. Total spare change saved in piggy locker is ₹${totalRoundupRupees.toLocaleString('en-IN')}. Ready for Sovereign Gold Bonds allocation.`
                    )
                  }
                  className="p-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* 1. INTERACTIVE 5-STEP TRANSACTION FLOW CHART */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block px-1">
                  End-to-End Subsidy & Savings Flowchart:
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {[
                    {
                      step: 1,
                      label: '1. DBT Inflow',
                      amount: totalInitialRupees,
                      desc: 'Initial Govt Grant',
                      badge: 'Treasury',
                      icon: Landmark,
                      color: 'border-blue-200 bg-blue-50/60 text-blue-800',
                    },
                    {
                      step: 2,
                      label: '2. Input Purchase',
                      amount: totalUtilizedRupees,
                      desc: 'POS Deducted',
                      badge: 'Fertilizer/Seed',
                      icon: Store,
                      color: 'border-emerald-200 bg-emerald-50/60 text-emerald-800',
                    },
                    {
                      step: 3,
                      label: '3. Active Child QR',
                      amount: totalRemainingRupees,
                      desc: 'Single Active Token',
                      badge: 'Live Balance',
                      icon: QrCode,
                      color: 'border-indigo-200 bg-indigo-50/60 text-indigo-800',
                    },
                    {
                      step: 4,
                      label: '4. Round-Off Saved',
                      amount: totalRoundupRupees,
                      desc: '₹10 Spare Change',
                      badge: 'Piggy Locker',
                      icon: Smartphone,
                      color: 'border-amber-200 bg-amber-50/60 text-amber-800',
                    },
                    {
                      step: 5,
                      label: '5. Gold & Farm Funds',
                      amount: totalInvestedRupees,
                      desc: 'Up to 11.4% p.a.',
                      badge: 'Invested',
                      icon: TrendingUp,
                      color: 'border-purple-200 bg-purple-50/60 text-purple-800',
                    },
                  ].map((node) => (
                    <div
                      key={node.step}
                      onClick={() => setActiveFlowStep(node.step)}
                      className={`cursor-pointer p-3 rounded-2xl border transition shadow-xs flex flex-col justify-between ${
                        activeFlowStep === node.step
                          ? `${node.color} ring-2 ring-indigo-500 shadow-md`
                          : 'bg-neutral-50/80 border-neutral-200/80 hover:bg-neutral-100/80'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <node.icon className="w-4 h-4 shrink-0 text-neutral-700" />
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-white/90 text-neutral-800 shadow-2xs">
                          {node.badge}
                        </span>
                      </div>
                      <div className="mt-2">
                        <h5 className="font-bold text-[11px] text-neutral-900 leading-snug">{node.label}</h5>
                        <p className="text-sm font-extrabold text-neutral-900 tabular-nums">
                          ₹{node.amount.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[9px] text-neutral-500 mt-0.5">{node.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Flow Step Detailed Inspection Card */}
                <div className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {activeFlowStep}
                    </div>
                    <div>
                      <p className="font-bold text-indigo-950 text-xs">
                        {activeFlowStep === 1 && 'Step 1: Direct Benefit Transfer (DBT) Grant Credit'}
                        {activeFlowStep === 2 && 'Step 2: Merchant POS Scanner Verified Input Deduction'}
                        {activeFlowStep === 3 && 'Step 3: Single Active Child QR Lineage Token Spawning'}
                        {activeFlowStep === 4 && 'Step 4: Automated ₹10 Round-Off Spare Change Ingestion'}
                        {activeFlowStep === 5 && 'Step 5: High-Yield Virtual Savings Locker Allocation'}
                      </p>
                      <p className="text-[11px] text-indigo-800">
                        {activeFlowStep === 1 && `₹${totalInitialRupees.toLocaleString('en-IN')} allocated from Central Treasury schemes.`}
                        {activeFlowStep === 2 && `₹${totalUtilizedRupees.toLocaleString('en-IN')} utilized for certified fertilizers and seeds at authorized merchants.`}
                        {activeFlowStep === 3 && `₹${totalRemainingRupees.toLocaleString('en-IN')} ready on current active child QR. Previous tokens are permanently closed.`}
                        {activeFlowStep === 4 && `₹${totalRoundupRupees.toLocaleString('en-IN')} collected from daily spends rounded to the nearest ₹10.`}
                        {activeFlowStep === 5 && `₹${totalInvestedRupees.toLocaleString('en-IN')} allocated across Sovereign Gold Bonds (11.4%) and Soil Health (8.5%).`}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-1 rounded-lg border border-indigo-100 shrink-0">
                    Step {activeFlowStep} of 5
                  </span>
                </div>
              </div>

              {/* 2. INTERACTIVE PIE & DONUT CHART */}
              <div className="p-4 rounded-3xl bg-neutral-50 border border-neutral-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                    Interactive Portfolio Donut Chart:
                  </span>

                  {/* Chart Mode Selector */}
                  <div className="flex gap-1 text-[11px] font-semibold bg-white p-1 rounded-xl border border-neutral-200 shadow-2xs">
                    <button
                      onClick={() => setVisualChartMode('subsidy')}
                      className={`px-2 py-0.5 rounded-lg transition ${
                        visualChartMode === 'subsidy' ? 'bg-indigo-600 text-white font-bold' : 'text-neutral-600'
                      }`}
                    >
                      Subsidy Utilization
                    </button>
                    <button
                      onClick={() => setVisualChartMode('investments')}
                      className={`px-2 py-0.5 rounded-lg transition ${
                        visualChartMode === 'investments' ? 'bg-indigo-600 text-white font-bold' : 'text-neutral-600'
                      }`}
                    >
                      Locker Portfolio
                    </button>
                  </div>
                </div>

                {/* Donut Chart Visual & Legend */}
                {visualChartMode === 'subsidy' ? (
                  <div className="flex items-center gap-5">
                    {/* SVG Donut */}
                    <div className="relative w-24 h-24 shrink-0">
                      <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="38" stroke="#EEF2FF" strokeWidth="16" fill="transparent" />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#6366F1"
                          strokeWidth="16"
                          strokeDasharray={`${(remainingPercent * 238.7) / 100} 238.7`}
                          fill="transparent"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#10B981"
                          strokeWidth="16"
                          strokeDasharray={`${(utilizationPercent * 238.7) / 100} 238.7`}
                          strokeDashoffset={`-${(remainingPercent * 238.7) / 100}`}
                          fill="transparent"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-extrabold text-xs text-neutral-900">{remainingPercent}%</span>
                        <span className="text-[8px] text-neutral-400 uppercase font-bold">Unused</span>
                      </div>
                    </div>

                    {/* Legend */}
                    <div className="flex-1 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-neutral-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                          <span className="font-medium">Unused Active QR</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">
                          ₹{totalRemainingRupees.toLocaleString('en-IN')} ({remainingPercent}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-neutral-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          <span className="font-medium">Input Purchases</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">
                          ₹{totalUtilizedRupees.toLocaleString('en-IN')} ({utilizationPercent}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-neutral-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                          <span className="font-medium">Piggy Bank Locker</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">
                          ₹{totalRoundupRupees.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-5">
                    {/* SVG Donut for Locker Investments */}
                    <div className="relative w-24 h-24 shrink-0">
                      <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="38" stroke="#F3F4F6" strokeWidth="16" fill="transparent" />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#F59E0B"
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(10, (pGold / Math.max(1, totalInvestedRupees)) * 238.7)} 238.7`}
                          fill="transparent"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#10B981"
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(10, (pSoil / Math.max(1, totalInvestedRupees)) * 238.7)} 238.7`}
                          strokeDashoffset={`-${(pGold / Math.max(1, totalInvestedRupees)) * 238.7}`}
                          fill="transparent"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-extrabold text-xs text-neutral-900">₹{totalInvestedRupees}</span>
                        <span className="text-[8px] text-neutral-400 uppercase font-bold">Invested</span>
                      </div>
                    </div>

                    {/* Legend */}
                    <div className="flex-1 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-neutral-700">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>Sovereign Gold (11.4%)</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">₹{pGold}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-neutral-700">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span>Soil Health (8.5%)</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">₹{pSoil}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-neutral-700">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          <span>Machinery Lease (9.2%)</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">₹{pMach}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-neutral-700">
                          <span className="w-2 h-2 rounded-full bg-purple-500" />
                          <span>Rural Infra Corp (7.8%)</span>
                        </span>
                        <span className="font-bold text-neutral-900 tabular-nums">₹{pCorp}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. POINT-WISE ACTIONABLE CARDS (Strictly No Paragraph Walls of Text) */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block px-1">
                  Point-Wise Actionable Recommendations:
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Point 1: Usable QR Balance */}
                  <div className="p-3 rounded-2xl bg-white border border-indigo-100/90 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 flex items-center gap-1">
                        <QrCode className="w-3 h-3" />
                        <span>Active Subsidy QR</span>
                      </span>
                      <span className="font-extrabold text-neutral-900 text-xs tabular-nums">
                        ₹{totalRemainingRupees.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-700 font-medium">
                      • Currently usable across {activeQrs.length} active token(s) at Cauvery Raitha Kendra. Single active token guarantee enforced.
                    </p>
                    <button
                      onClick={() => primaryQr && setSelectedQrModal(primaryQr)}
                      className="text-[10px] text-indigo-600 font-bold hover:underline inline-flex items-center gap-1 pt-0.5"
                    >
                      Show Active QR <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Point 2: Matched Official Grant */}
                  <div className="p-3 rounded-2xl bg-white border border-indigo-100/90 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 flex items-center gap-1">
                        <Sprout className="w-3 h-3" />
                        <span>Matched Scheme</span>
                      </span>
                      <span className="text-[10px] font-bold text-neutral-500">Verified</span>
                    </div>
                    <p className="text-[11px] text-neutral-700 font-medium">
                      • {state.schemes[0]?.title || 'PM-KISAN Samman Nidhi'}. Verified criteria for {state.profile.farmerCategory} (3.5 Acres).
                    </p>
                    <button
                      onClick={() => setBeneficiaryTab('schemes')}
                      className="text-[10px] text-emerald-700 font-bold hover:underline inline-flex items-center gap-1 pt-0.5"
                    >
                      Explore Schemes <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Point 3: DBT Inflow Window Forecast */}
                  <div className="p-3 rounded-2xl bg-white border border-indigo-100/90 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>DBT Cycle Forecast</span>
                      </span>
                      <span className="text-[10px] font-bold text-blue-700">35–40 Days</span>
                    </div>
                    <p className="text-[11px] text-neutral-700 font-medium">
                      • Next kharif installment expected in 35–40 days following state treasury reconciliation.
                    </p>
                  </div>

                  {/* Point 4: Piggy Bank Round-Up Tip */}
                  <div className="p-3 rounded-2xl bg-white border border-indigo-100/90 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 flex items-center gap-1">
                        <Coins className="w-3 h-3" />
                        <span>Piggy Locker Growth</span>
                      </span>
                      <span className="font-extrabold text-neutral-900 text-xs tabular-nums">
                        ₹{totalRoundupRupees.toLocaleString('en-IN')} Saved
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-700 font-medium">
                      • ₹{totalRoundupRupees} spare change ready to allocate into Sovereign Gold Bonds (11.4% est. p.a.).
                    </p>
                    <button
                      onClick={() => {
                        setBeneficiaryTab('piggy');
                        setShowInvestModal(true);
                      }}
                      className="text-[10px] text-amber-700 font-bold hover:underline inline-flex items-center gap-1 pt-0.5"
                    >
                      Allocate to Gold Bonds <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}

        {/* ==================== SUB-TAB 4: SCHEMES & RAG ==================== */}
        {beneficiaryTab === 'schemes' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (5 cols): AI Coach & Financial Diagnosis */}
              <div className="lg:col-span-5 space-y-6">
                {/* AI Voice & Text RAG Coach Card */}
                <div className="bg-white rounded-3xl p-5 border border-neutral-200 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>ArthaAI RAG Coach ({state.profile.language.toUpperCase()})</span>
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                  Visual Flow & Analytics
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Borewell & drip irrigation subsidies',
                  'Tractor & machinery schemes',
                  'Crop insurance (PMFBY) claim',
                  'How much subsidy QR balance is left?',
                  'When is my next DBT expected?',
                  'Invest Piggy Locker into Gold Bonds',
                ].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      setAiQuery(preset);
                      askAiCoach(preset);
                    }}
                    className="text-xs p-2 rounded-xl bg-neutral-100 text-neutral-800 hover:bg-indigo-600 hover:text-white transition text-left"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="Ask in your language..."
                  className="flex-1 px-3 py-2.5 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') askAiCoach();
                  }}
                />
                <button
                  type="button"
                  onClick={startPushToTalk}
                  className={`p-2.5 rounded-2xl border transition ${
                    isListening ? 'bg-red-600 text-white animate-pulse' : 'bg-neutral-50 text-indigo-600 border-neutral-200'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  onClick={() => askAiCoach()}
                  disabled={aiLoading}
                  className="px-3.5 py-2.5 rounded-2xl bg-indigo-600 text-white text-xs font-bold active:scale-95 transition"
                >
                  {aiLoading ? '...' : 'Ask'}
                </button>
              </div>

              {/* VISUALIZED, POINT-WISE RAG OUTPUT WITH FLOWCHART & PIE CHART */}
              {aiResponse && (
                <div className="rounded-2xl bg-gradient-to-br from-indigo-50/70 to-purple-50/50 border border-indigo-100 p-4 space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b border-indigo-100/80 pb-2">
                    <span className="font-extrabold text-indigo-900 text-xs flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Financial Diagnosis ({aiResponse.engine})</span>
                    </span>
                    <button
                      onClick={() => speakResponse(aiResponse.answer)}
                      className="flex items-center gap-1 text-indigo-700 bg-white px-2.5 py-1 rounded-xl shadow-xs font-semibold hover:bg-indigo-50 transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Read
                    </button>
                  </div>

                  {/* 1. VISUAL TRANSACTION FLOWCHART */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Subsidy & Savings Flowchart:
                    </span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(aiResponse.flowchartSteps || [
                        { step: 1, label: 'DBT Grant', amount: totalInitialRupees, desc: 'Initial Benefit Credit' },
                        { step: 2, label: 'Merchant POS', amount: totalUtilizedRupees, desc: 'Deduction for Inputs' },
                        { step: 3, label: 'Child QR', amount: totalRemainingRupees, desc: 'Active Usable Remainder' },
                        { step: 4, label: 'Piggy Bank', amount: totalRoundupRupees, desc: 'Round-Up Locker Savings' },
                      ]).map((st) => (
                        <div key={st.step} className="p-2.5 rounded-2xl bg-white border border-indigo-100 shadow-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                              Step {st.step}
                            </span>
                            <span className="font-extrabold text-neutral-900 tabular-nums">
                              ₹{st.amount.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <h5 className="font-bold text-[11px] text-neutral-800 leading-tight">{st.label}</h5>
                          <p className="text-[10px] text-neutral-400 leading-none">{st.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. SPENDING & SUBSIDY DONUT / PIE CHART */}
                  <div className="p-3.5 rounded-2xl bg-white border border-indigo-100 space-y-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Transaction Portfolio Breakdown:
                    </span>

                    <div className="flex items-center gap-4">
                      {/* SVG Donut */}
                      <div className="relative w-20 h-20 shrink-0">
                        <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="38" stroke="#EEF2FF" strokeWidth="16" fill="transparent" />
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#6366F1"
                            strokeWidth="16"
                            strokeDasharray={`${(remainingPercent * 238.7) / 100} 238.7`}
                            fill="transparent"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#10B981"
                            strokeWidth="16"
                            strokeDasharray={`${(utilizationPercent * 238.7) / 100} 238.7`}
                            strokeDashoffset={`-${(remainingPercent * 238.7) / 100}`}
                            fill="transparent"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center font-bold text-[11px] text-neutral-800">
                          {remainingPercent}%
                        </div>
                      </div>

                      {/* Legend */}
                      <div className="flex-1 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-neutral-600">
                            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                            <span>Unused Active QR</span>
                          </span>
                          <span className="font-bold text-neutral-900 tabular-nums">
                            ₹{totalRemainingRupees.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-neutral-600">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            <span>Input Purchases</span>
                          </span>
                          <span className="font-bold text-neutral-900 tabular-nums">
                            ₹{totalUtilizedRupees.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-neutral-600">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                            <span>Piggy Bank Locker</span>
                          </span>
                          <span className="font-bold text-neutral-900 tabular-nums">
                            ₹{totalRoundupRupees.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. CRISP POINT-WISE INSIGHT BULLETS (NOT PARAGRAPH TEXT) */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Point-Wise Actionable Insights:
                    </span>
                    <div className="space-y-1.5">
                      {aiResponse.answer
                        .split('\n')
                        .filter((line) => line.trim().length > 0)
                        .map((point, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-white border border-indigo-100/90 flex items-start gap-2 shadow-xs"
                          >
                            <div className="w-5 h-5 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                              {idx === 0 ? (
                                <Wallet className="w-3.5 h-3.5" />
                              ) : idx === 1 ? (
                                <Sprout className="w-3.5 h-3.5" />
                              ) : idx === 2 ? (
                                <Clock className="w-3.5 h-3.5" />
                              ) : (
                                <Coins className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-800 leading-snug font-medium">
                              {point.replace(/^[•*0-9.]+\s*/, '')}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Citations */}
                  {aiResponse.citations?.map((cit, i) => (
                    <div key={i} className="pt-2 border-t border-indigo-100 flex items-center justify-between text-[10px] text-neutral-500">
                      <span>Verified Scheme: {cit.title}</span>
                      <a href={cit.url} target="_blank" rel="noreferrer" className="text-indigo-700 font-bold underline inline-flex items-center gap-1">
                        Official Portal <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (7 cols): ArthaAI RAG Hybrid Ranking Engine Explorer */}
          <div className="lg:col-span-7 space-y-6">
            {/* ========================================================================= */}
            {/* ARTHAAI RAG ENGINE • MYSCHEME HYBRID RANK EXPLORER (mkmithun6459/ArthaAI_RAG) */}
            {/* ========================================================================= */}
            <div className="bg-white rounded-3xl p-5 border border-indigo-100 shadow-soft space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>ArthaAI RAG Hybrid Ranking Engine</span>
                    </h3>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Integrated from <span className="font-semibold text-indigo-700">mkmithun6459/ArthaAI_RAG</span> • 2,066 authentic Indian Government schemes
                  </p>
                </div>
                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
                    ChromaDB Vector & Keyword Rank
                  </span>
                </div>
              </div>

              {/* State & Category Filter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                    State / Jurisdiction Filter:
                  </label>
                  <select
                    value={ragSelectedState}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRagSelectedState(val);
                      fetchRagSchemes(ragSearchQuery, val, ragSelectedCategory);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-semibold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Karnataka">Karnataka (Default State Filter)</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                    <option value="Uttar Pradesh">Uttar Pradesh</option>
                    <option value="All">All India / Central Government</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                    Occupation / Domain:
                  </label>
                  <select
                    value={ragSelectedCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRagSelectedCategory(val);
                      fetchRagSchemes(ragSearchQuery, ragSelectedState, val);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-semibold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="All">All Agricultural Domains</option>
                    <option value="Agriculture">Agriculture & Field Crops</option>
                    <option value="Horticulture">Horticulture & Drip Irrigation</option>
                    <option value="Dairy">Dairy & Milk Cooperatives</option>
                    <option value="Cattle Rearing">Cattle Rearing & Gokul Mission</option>
                    <option value="Poultry">Poultry & Breeder Feed</option>
                    <option value="Fisheries">Fisheries & Aquaculture</option>
                    <option value="Sericulture">Sericulture & Silk Samagra</option>
                  </select>
                </div>
              </div>

              {/* RAG Search Bar & Preset Query Chips */}
              <div className="space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchRagSchemes(ragSearchQuery, ragSelectedState, ragSelectedCategory);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={ragSearchQuery}
                      onChange={(e) => setRagSearchQuery(e.target.value)}
                      placeholder="Search schemes (e.g. irrigation borewell, crop insurance, tractor)..."
                      className="w-full pl-8 pr-8 py-2 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    {ragSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setRagSearchQuery('');
                          fetchRagSchemes('', ragSelectedState, ragSelectedCategory);
                        }}
                        className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={ragLoading}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 active:scale-95 transition"
                  >
                    {ragLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    <span>Rank</span>
                  </button>
                </form>

                {/* Preset Chips from ArthaAI_RAG Repository Tests */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <span className="text-[10px] text-neutral-400 py-1 font-semibold flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>RAG Presets:</span>
                  </span>
                  {[
                    { label: 'Irrigation & Borewell', q: 'What schemes help farmers with irrigation and borewells?' },
                    { label: 'Crop Insurance (PMFBY)', q: 'Which schemes provide crop insurance and fasal bima?' },
                    { label: 'Farm Equipment & Tractor', q: 'Which schemes help farmers buy agricultural machinery and equipment?' },
                    { label: 'Kisan Credit & Subsidies', q: 'Kisan credit card low interest loans and fertilizer subsidy' },
                    { label: 'Solar Pump (PM-KUSUM)', q: 'Solar water pump subsidy PM KUSUM' },
                    { label: 'Ganga Kalyana (Karnataka)', q: 'Ganga Kalyana Scheme borewell irrigation Karnataka' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setRagSearchQuery(preset.q);
                        fetchRagSchemes(preset.q, ragSelectedState, ragSelectedCategory);
                      }}
                      className={`text-[11px] px-2.5 py-1 rounded-xl transition border font-medium ${
                        ragSearchQuery === preset.q
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-neutral-100 hover:bg-indigo-50 text-neutral-700 border-neutral-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* RAG Search Results Header */}
              <div className="flex items-center justify-between pt-2 border-t border-indigo-100/70 text-xs">
                <span className="font-bold text-neutral-700">
                  {ragLoading ? 'Ranking schemes...' : `${ragSchemes.length} Ranked Results for "${ragSearchQuery || 'All'}" in ${ragSelectedState}`}
                </span>
                <span className="text-[10px] text-neutral-400">
                  Semantic + BM25 Hybrid Score
                </span>
              </div>

              {/* Ranked Scheme Cards */}
              <div className="space-y-3">
                {ragLoading ? (
                  <div className="py-8 text-center text-neutral-400 space-y-2">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500" />
                    <p className="text-xs font-semibold">Performing hybrid embedding & keyword retrieval...</p>
                  </div>
                ) : ragSchemes.length === 0 ? (
                  <div className="py-6 text-center text-neutral-500 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200 space-y-2">
                    <Info className="w-5 h-5 mx-auto text-neutral-400" />
                    <p className="text-xs font-medium">No matching government schemes found for this query.</p>
                    <button
                      onClick={() => {
                        setRagSearchQuery('');
                        fetchRagSchemes('', ragSelectedState, 'All');
                      }}
                      className="text-xs font-bold text-indigo-600 hover:underline"
                    >
                      Reset filters & show all {ragSelectedState} schemes
                    </button>
                  </div>
                ) : (
                  ragSchemes.map((sch) => {
                    const isExpanded = ragExpandedSchemeId === sch.id;
                    return (
                      <div
                        key={sch.id}
                        className={`p-4 rounded-2xl transition border ${
                          sch.rank === 1
                            ? 'bg-gradient-to-r from-indigo-50/40 via-white to-purple-50/30 border-indigo-300 shadow-sm'
                            : 'bg-white border-neutral-200 hover:border-indigo-200 shadow-2xs'
                        }`}
                      >
                        {/* Header: Rank, Match %, Level */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg flex items-center gap-1 ${
                                sch.rank === 1
                                  ? 'bg-indigo-600 text-white'
                                  : sch.rank === 2
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : 'bg-neutral-100 text-neutral-700'
                              }`}
                            >
                              <span>Rank #{sch.rank}</span>
                            </span>

                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {sch.matchPercent}% Match
                            </span>

                            {sch.keywordHits && sch.keywordHits > 0 ? (
                              <span className="text-[10px] font-semibold text-neutral-400">
                                • {sch.keywordHits} keyword hit(s)
                              </span>
                            ) : null}
                          </div>

                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              sch.level === 'Central Government'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-purple-50 text-purple-700 border border-purple-200'
                            }`}
                          >
                            {sch.level} • {sch.stateMinistry}
                          </span>
                        </div>

                        {/* Title & Slug */}
                        <h4 className="font-bold text-sm text-neutral-900 leading-snug pt-1">
                          {sch.name}
                        </h4>

                        {/* Benefits Summary */}
                        <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed pt-1">
                          {sch.benefits || sch.description}
                        </p>

                        {/* Action Buttons & Accordion Toggle */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 mt-2 border-t border-neutral-100 text-xs">
                          <button
                            type="button"
                            onClick={() => setRagExpandedSchemeId(isExpanded ? null : sch.id)}
                            className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1"
                          >
                            <span>{isExpanded ? 'Hide Details' : 'View Full Details & Criteria'}</span>
                            <ChevronRight
                              className={`w-3.5 h-3.5 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                            />
                          </button>

                          <div className="flex items-center gap-1.5">
                            {/* Ask AI Coach button */}
                            <button
                              type="button"
                              onClick={() => {
                                const q = `Tell me about the eligibility and benefits of ${sch.name}`;
                                setAiQuery(q);
                                askAiCoach(q);
                                window.scrollTo({ top: 300, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] flex items-center gap-1 transition"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Ask AI Coach</span>
                            </button>

                            {/* Official Portal Link */}
                            {sch.officialLink && (
                              <a
                                href={sch.officialLink}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] flex items-center gap-1 transition shadow-xs"
                              >
                                <span>Official Portal</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* EXPANDED ACCORDION: FULL DETAILS FROM MYSCHEME DATASET */}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-indigo-100/80 bg-neutral-50/70 p-3.5 rounded-xl space-y-2.5 text-xs">
                            {sch.description && (
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                                  Scheme Overview:
                                </span>
                                <p className="text-[11px] text-neutral-700 leading-relaxed mt-0.5">
                                  {sch.description}
                                </p>
                              </div>
                            )}

                            {sch.eligibilityCriteria && (
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                                  Eligibility Criteria:
                                </span>
                                <p className="text-[11px] text-neutral-700 leading-relaxed mt-0.5 whitespace-pre-line">
                                  {sch.eligibilityCriteria}
                                </p>
                              </div>
                            )}

                            {sch.documentsRequired && (
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">
                                  Documents Required:
                                </span>
                                <p className="text-[11px] text-neutral-700 leading-relaxed mt-0.5 whitespace-pre-line">
                                  {sch.documentsRequired}
                                </p>
                              </div>
                            )}

                            {sch.applicationProcess && (
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 block">
                                  Application Process ({sch.applicationMode}):
                                </span>
                                <p className="text-[11px] text-neutral-700 leading-relaxed mt-0.5 whitespace-pre-line">
                                  {sch.applicationProcess}
                                </p>
                              </div>
                            )}

                            {sch.exclusions && (
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                                  Exclusions / Ineligibility:
                                </span>
                                <p className="text-[11px] text-neutral-700 leading-relaxed mt-0.5">
                                  {sch.exclusions}
                                </p>
                              </div>
                            )}

                            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80">
                              <span className="text-[10px] text-neutral-500">
                                Scheme Slug: <code className="bg-white px-1.5 py-0.5 rounded border border-neutral-200">{sch.slug}</code>
                              </span>
                              {sch.mySchemeUrl && (
                                <a
                                  href={sch.mySchemeUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[10px] font-bold text-indigo-700 hover:underline flex items-center gap-1"
                                >
                                  <span>View on myScheme.gov.in</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )}
  </main>

  {/* ===================== FLOATING BOTTOM NAVIGATION DOCK (Mobile Only - Desktop uses Top Header Nav) ===================== */}
  <div className="fixed bottom-0 inset-x-0 z-40 p-4 pointer-events-none md:hidden">
    <div className="max-w-md mx-auto pointer-events-auto">
          <div className="relative bg-white/95 backdrop-blur-xl border border-neutral-200/80 rounded-[32px] px-3 py-2 shadow-dock flex items-center justify-around">
            {/* Tab 1: Wallet (Home) */}
            <button
              onClick={() => setBeneficiaryTab('wallet')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition ${
                beneficiaryTab === 'wallet' ? 'text-indigo-600 font-bold' : 'text-neutral-400 hover:text-neutral-700'
              }`}
            >
              <Wallet className="w-5 h-5 stroke-[2.2]" />
              <span className="text-[10px] font-medium leading-none">Wallet</span>
            </button>

            {/* Tab 2: Piggy Bank */}
            <button
              onClick={() => setBeneficiaryTab('piggy')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition ${
                beneficiaryTab === 'piggy' ? 'text-indigo-600 font-bold' : 'text-neutral-400 hover:text-neutral-700'
              }`}
            >
              <Coins className="w-5 h-5 stroke-[2.2]" />
              <span className="text-[10px] font-medium leading-none">Piggy Bank</span>
            </button>

            {/* ELEVATED CENTER ACTION BUTTON: SHOW QR MODAL */}
            <div className="relative -top-5 flex flex-col items-center">
              <button
                onClick={() => primaryQr && setSelectedQrModal(primaryQr)}
                className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 text-white flex items-center justify-center shadow-fab border-4 border-white active:scale-95 transition"
                title="Show QR Code"
              >
                <QrCode className="w-6 h-6 stroke-[2.5]" />
              </button>
              <span className="text-[10px] font-bold text-indigo-700 mt-1">My QR</span>
            </div>

            {/* Tab 3: Google Messages Simulator */}
            <button
              onClick={() => setBeneficiaryTab('messages')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition ${
                beneficiaryTab === 'messages' ? 'text-indigo-600 font-bold' : 'text-neutral-400 hover:text-neutral-700'
              }`}
            >
              <Smartphone className="w-5 h-5 stroke-[2.2]" />
              <span className="text-[10px] font-medium leading-none">SMS Tx</span>
            </button>

            {/* Tab 4: Schemes & RAG */}
            <button
              onClick={() => setBeneficiaryTab('schemes')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition ${
                beneficiaryTab === 'schemes' ? 'text-indigo-600 font-bold' : 'text-neutral-400 hover:text-neutral-700'
              }`}
            >
              <Sparkles className="w-5 h-5 stroke-[2.2]" />
              <span className="text-[10px] font-medium leading-none">Schemes</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================== MODAL: INVEST SAVINGS LOCKER INTO MOCK FUNDS ===================== */}
      {showInvestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="max-w-sm sm:max-w-lg w-full rounded-[32px] bg-white p-6 sm:p-7 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-neutral-900 flex items-center gap-1.5">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <span>Allocate Round-Off Savings</span>
                </h3>
                <p className="text-xs text-neutral-500">
                  Locker Balance: ₹{totalRoundupRupees.toLocaleString('en-IN')} available
                </p>
              </div>
              <button
                onClick={() => setShowInvestModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {investSuccessMsg && (
              <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-900 text-xs border border-emerald-200 font-semibold">
                {investSuccessMsg}
              </div>
            )}

            <form onSubmit={handleConfirmInvestment} className="space-y-3.5">
              {/* Fund Selection */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Select Investment Fund:
                </label>
                <div className="space-y-2">
                  {(
                    Object.keys(fundDetails) as Array<keyof typeof fundDetails>
                  ).map((key) => {
                    const f = fundDetails[key];
                    const Icon = f.icon;
                    return (
                      <div
                        key={key}
                        onClick={() => setInvestFund(key)}
                        className={`cursor-pointer p-3 rounded-2xl border text-xs flex items-center justify-between transition ${
                          investFund === key
                            ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                            : 'bg-neutral-50 border-neutral-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                              investFund === key ? 'bg-indigo-600 text-white' : 'bg-white text-neutral-600'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-neutral-900 block">{f.name}</span>
                            <span className="text-[10px] text-emerald-600 font-medium">
                              {f.rateLabel} · {f.risk}
                            </span>
                          </div>
                        </div>
                        {investFund === key && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Investment Amount from Locker (₹)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="10"
                    max={totalRoundupRupees}
                    value={investAmount}
                    onChange={(e) => setInvestAmount(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-2xl bg-neutral-50 border border-neutral-200 text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setInvestAmount(String(totalRoundupRupees))}
                    className="px-3 py-2 rounded-2xl bg-neutral-100 text-neutral-700 font-bold text-xs"
                  >
                    Use Max
                  </button>
                </div>
              </div>

              {/* Tenure Selector */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Projected Compounding Period:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 3, 5].map((yr) => (
                    <button
                      type="button"
                      key={yr}
                      onClick={() => setInvestYears(yr)}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        investYears === yr
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {yr} Year{yr > 1 ? 's' : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Projected Growth Calculator Output */}
              <div className="p-3.5 rounded-2xl bg-neutral-900 text-white space-y-2 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Projected Return Estimate ({currentFund.rateLabel}):
                </span>
                <div className="flex justify-between items-baseline">
                  <span className="text-neutral-300">Principal Invested:</span>
                  <span className="font-bold tabular-nums">₹{calcPrincipal}</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-emerald-400">Projected Gain:</span>
                  <span className="font-bold text-emerald-400 tabular-nums">+₹{projectedGain}</span>
                </div>
                <div className="flex justify-between items-baseline pt-1.5 border-t border-white/10 text-sm">
                  <span className="font-bold">Maturity Value ({investYears}y):</span>
                  <span className="font-extrabold text-indigo-400 tabular-nums">
                    ₹{projectedFutureValue}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingInvest || calcPrincipal <= 0}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition"
              >
                {submittingInvest ? 'Allocating...' : 'Confirm Allocation from Locker'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ===================== FULLSCREEN HIGH-CONTRAST QR MODAL ===================== */}
      {selectedQrModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="max-w-sm sm:max-w-md w-full rounded-[32px] bg-white p-6 sm:p-7 space-y-4 shadow-2xl border border-neutral-100">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-100 text-indigo-700">
                {selectedQrModal.status} · {selectedQrModal.parentQrId ? 'CHILD QR' : 'PARENT QR'}
              </span>
              <button
                onClick={() => setSelectedQrModal(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center hover:bg-neutral-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-bold text-base text-neutral-900">{selectedQrModal.schemeName}</h3>
              <div className="text-3xl font-extrabold text-indigo-600 tabular-nums">
                ₹{(selectedQrModal.remainingSnapshotPaise / 100).toLocaleString('en-IN')}.00
              </div>
              <p className="text-xs text-neutral-400">Authoritative Tracked Subsidy Balance</p>
            </div>

            <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-200 flex flex-col items-center justify-center">
              <QRCodeSVG
                value={`${appOrigin}/verify/${selectedQrModal.opaqueToken}`}
                size={210}
                level="M"
              />
              <p className="mt-3 text-[10px] font-mono text-neutral-500 break-all text-center">
                Token: {selectedQrModal.opaqueToken}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-50/60 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-neutral-500">QR ID:</span>
                <span className="font-mono font-bold text-neutral-800">{selectedQrModal.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Zero-PII Protection:</span>
                <span className="font-bold text-emerald-600">Opaque Reference Only</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedQrModal(null)}
              className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-bold text-xs shadow-md"
            >
              Done Scanning
            </button>
          </div>
        </div>
      )}

      {/* ===================== LOG SPEND MODAL ===================== */}
      {showLogSpendModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm sm:max-w-md w-full rounded-[32px] bg-white p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-neutral-900 flex items-center gap-2">
                <Coins className="w-5 h-5 text-indigo-600" />
                <span>Log UPI Spend & Round-Off</span>
              </h3>
              <button
                onClick={() => setShowLogSpendModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Entering ₹488 rounds up to ₹490, saving ₹2 into your Piggy Bank locker.
            </p>

            <form onSubmit={handleAddManualExpense} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Amount Spent (₹)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 488"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Payment App
                </label>
                <select
                  value={expenseApp}
                  onChange={(e) => setExpenseApp(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs font-semibold"
                >
                  <option value="PhonePe">PhonePe</option>
                  <option value="GPay">Google Pay</option>
                  <option value="Paytm">Paytm</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  placeholder="e.g. Seeds, Diesel, Groceries"
                  className="w-full px-3 py-2.5 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-bold text-xs shadow-md mt-2"
              >
                Record Expense & Round-Off
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
