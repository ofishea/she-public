import { paystackFetchAllPages } from "./client";
import type {
  AccountWithTransactions,
  PaystackDedicatedAccount,
  PaystackTransaction,
  PaystackTransactionMetadata,
  TransparencyAccount,
  TransparencyDashboard,
  TransparencyTransaction,
} from "./types";

const PUBLIC_ACCOUNT_NUMBER =
  process.env.PUBLIC_ACCOUNT_NUMBER ?? "9770042934";

const DVA_CHANNELS = new Set(["dedicated_nuban", "bank_transfer"]);

function toTransparencyAccount(
  account: PaystackDedicatedAccount,
): TransparencyAccount {
  return {
    id: String(account.id),
    accountNumber: account.account_number,
    accountName: account.account_name,
    bankName: account.bank.name,
    currency: account.currency,
    customerEmail: account.customer.email,
    active: account.active && account.assigned,
  };
}

function toTransparencyTransaction(
  tx: PaystackTransaction,
): TransparencyTransaction {
  const auth = tx.authorization ?? ({} as PaystackTransaction["authorization"]);

  return {
    id: String(tx.id),
    reference: tx.reference,
    amount: tx.amount,
    currency: tx.currency,
    status: tx.status,
    channel: tx.channel,
    paidAt: tx.paid_at,
    createdAt: tx.created_at,
    fees: tx.fees,
    senderName: auth.sender_name ?? null,
    senderBank: auth.sender_bank ?? auth.bank ?? null,
    senderAccount: auth.sender_bank_account_number ?? null,
    narration: auth.narration ?? tx.message,
    gatewayResponse: tx.gateway_response,
  };
}

function parseMetadata(
  metadata: PaystackTransaction["metadata"],
): PaystackTransactionMetadata | null {
  if (!metadata) return null;
  if (typeof metadata === "string") {
    try {
      return JSON.parse(metadata) as PaystackTransactionMetadata;
    } catch {
      return null;
    }
  }
  return metadata;
}

function getReceiverAccountNumber(tx: PaystackTransaction): string | null {
  const fromAuth = tx.authorization?.receiver_bank_account_number;
  if (fromAuth) return fromAuth.trim();

  const meta = parseMetadata(tx.metadata);
  const fromMeta = meta?.receiver_account_number;
  if (typeof fromMeta === "string" && fromMeta) return fromMeta.trim();

  return null;
}

function buildCustomerAccountMap(
  accounts: PaystackDedicatedAccount[],
): Map<number, string> {
  const map = new Map<number, string>();
  for (const account of accounts) {
    map.set(account.customer.id, account.account_number);
  }
  return map;
}

function assignTransactionToAccount(
  tx: PaystackTransaction,
  accountNumbers: Set<string>,
  customerToAccount: Map<number, string>,
): string | null {
  const receiver = getReceiverAccountNumber(tx);
  if (receiver && accountNumbers.has(receiver)) {
    return receiver;
  }

  const customerId = tx.customer?.id;
  if (customerId && customerToAccount.has(customerId)) {
    const accountNumber = customerToAccount.get(customerId)!;
    if (DVA_CHANNELS.has(tx.channel) || tx.authorization?.channel === "dedicated_nuban") {
      return accountNumber;
    }
  }

  return null;
}

export async function fetchTransparencyDashboard(): Promise<TransparencyDashboard> {
  const maxTransactionPages = Number(
    process.env.PAYSTACK_MAX_TRANSACTION_PAGES ?? "20",
  );

  const [dedicatedAccounts, transactions] = await Promise.all([
    paystackFetchAllPages<PaystackDedicatedAccount>("/dedicated_account", {
      currency: "NGN",
    }),
    paystackFetchAllPages<PaystackTransaction>(
      "/transaction",
      { status: "success" },
      maxTransactionPages,
    ),
  ]);

  const publicAccount = dedicatedAccounts.find(
    (a) =>
      a.account_number === PUBLIC_ACCOUNT_NUMBER &&
      a.active &&
      a.assigned,
  );

  if (!publicAccount) {
    return {
      accounts: [],
      unassignedTransactions: [],
      transfers: [],
      balances: [],
      lastSyncedAt: new Date().toISOString(),
      totals: {
        accounts: 0,
        transactions: 0,
        totalVolumeKobo: 0,
        transfers: 0,
        totalTransferredKobo: 0,
      },
    };
  }

  const accountNumbers = new Set([PUBLIC_ACCOUNT_NUMBER]);
  const customerToAccount = buildCustomerAccountMap([publicAccount]);

  const accountTxs: PaystackTransaction[] = [];

  for (const tx of transactions) {
    const accountNumber = assignTransactionToAccount(
      tx,
      accountNumbers,
      customerToAccount,
    );

    if (accountNumber === PUBLIC_ACCOUNT_NUMBER) {
      accountTxs.push(tx);
    }
  }

  const transparencyTxs = accountTxs
    .map(toTransparencyTransaction)
    .sort(
      (a, b) =>
        new Date(b.paidAt ?? b.createdAt).getTime() -
        new Date(a.paidAt ?? a.createdAt).getTime(),
    );

  const totalReceived = transparencyTxs.reduce((sum, t) => sum + t.amount, 0);
  const totalCharges = transparencyTxs.reduce(
    (sum, t) => sum + (t.fees ?? 0),
    0,
  );

  const accounts: AccountWithTransactions[] = [
    {
      ...toTransparencyAccount(publicAccount),
      transactions: transparencyTxs,
      totalReceived,
      totalCharges,
      transactionCount: transparencyTxs.length,
    },
  ];

  return {
    accounts,
    unassignedTransactions: [],
    transfers: [],
    balances: [],
    lastSyncedAt: new Date().toISOString(),
    totals: {
      accounts: 1,
      transactions: transparencyTxs.length,
      totalVolumeKobo: totalReceived,
      transfers: 0,
      totalTransferredKobo: 0,
    },
  };
}
