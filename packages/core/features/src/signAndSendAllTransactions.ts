import type { SolanaSignatureScheme } from './signatureScheme.js';
import type { SolanaTransactionVersion } from './signTransaction.js';
import type {
    SolanaSignAndSendTransactionInput,
    SolanaSignAndSendTransactionOutput,
} from './signAndSendTransaction.js';

/** Name of the feature */
export const SignAndSendAllTransactions = 'solana:signAndSendAllTransactions';

/** TODO: docs */
export type SolanaSignAndSendAllTransactionsFeature = {
    /** Name of the feature. */
    readonly [SignAndSendAllTransactions]: {
        /** Version of the feature API. */
        readonly version: SolanaSignAndSendAllTransactionsVersion;

        /** TODO: docs */
        readonly supportedTransactionVersions: readonly SolanaTransactionVersion[];

        /**
         * Signature schemes of the accounts that this wallet can sign transactions with.
         * If not provided, the wallet can only sign with Ed25519 accounts.
         * A wallet advertising version 2.0.0 of the feature must provide it.
         */
        readonly supportedSignatureSchemes?: readonly SolanaSignatureScheme[];

        /**
         * Sign transactions using the account's secret key and send them to the chain.
         *
         * @param inputs {SolanaSignAndSendTransactionInput[]} Inputs for signing and sending multiple transactions.
         * @param options {SolanaSignAndSendAllTransactionsOptions} Options for signing and sending transactions.
         *
         * @return Outputs of signing and sending transactions.
         */
        readonly signAndSendAllTransactions: SolanaSignAndSendAllTransactionsMethod;
    };
};

/**
 * Version of the feature.
 * A wallet advertising version 2.0.0 conforms to the [Solana Wallet Standard 2.0 specification](https://github.com/anza-xyz/wallet-standard/blob/master/SPEC.md).
 */
export type SolanaSignAndSendAllTransactionsVersion = '1.0.0' | '2.0.0';

/** TODO: docs */
export type SolanaSignAndSendAllTransactionsMethod = (
    inputs: readonly SolanaSignAndSendTransactionInput[],
    options?: SolanaSignAndSendAllTransactionsOptions
) => Promise<readonly PromiseSettledResult<SolanaSignAndSendTransactionOutput>[]>;

/** Options for signing and sending multiple transactions. */
export type SolanaSignAndSendAllTransactionsOptions = {
    /** Mode for signing and sending transactions. */
    readonly mode?: SolanaSignAndSendAllTransactionsMode;
};

/** Mode for signing and sending transactions. */
export type SolanaSignAndSendAllTransactionsMode = 'parallel' | 'serial';
