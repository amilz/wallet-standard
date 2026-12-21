import type { IdentifierString, WalletAccount } from '@wallet-standard/base';
import type { SolanaSignatureScheme, SolanaTypedSignerAccount } from './signatureScheme.js';

/** Name of the feature. */
export const SolanaSignTransaction = 'solana:signTransaction';

/** TODO: docs */
export type SolanaSignTransactionFeature = {
    /** Name of the feature. */
    readonly [SolanaSignTransaction]: {
        /** Version of the feature API. */
        readonly version: SolanaSignTransactionVersion;

        /** TODO: docs */
        readonly supportedTransactionVersions: readonly SolanaTransactionVersion[];

        /**
         * Signature schemes of the accounts that this wallet can sign transactions with.
         * If not provided, the wallet can only sign with Ed25519 accounts.
         * A wallet advertising version 2.0.0 of the feature must provide it.
         */
        readonly supportedSignatureSchemes?: readonly SolanaSignatureScheme[];

        /**
         * Sign transactions using the account's secret key.
         *
         * @param inputs Inputs for signing transactions.
         *
         * @return Outputs of signing transactions.
         */
        readonly signTransaction: SolanaSignTransactionMethod;
    };
};

/**
 * Version of the feature.
 * A wallet advertising version 2.0.0 conforms to the [Solana Wallet Standard 2.0 specification](https://github.com/anza-xyz/wallet-standard/blob/master/SPEC.md).
 */
export type SolanaSignTransactionVersion = '1.0.0' | '2.0.0';

/**
 * Transaction format that a wallet can sign.
 *
 * - `'legacy'` and `0` are the legacy and v0 formats.
 * - `1` is the v1 format ([SIMD-0385](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0385-transaction-v1.md)).
 * - `2` is the v2 format ([SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md)),
 *   which is the v1 format with typed signatures.
 */
export type SolanaTransactionVersion = 'legacy' | 0 | 1 | 2;

/** TODO: docs */
export type SolanaSignTransactionMethod = (
    ...inputs: readonly SolanaSignTransactionInput[]
) => Promise<readonly SolanaSignTransactionOutput[]>;

/** Input for signing a transaction. */
export interface SolanaSignTransactionInput {
    /** Account to use. */
    readonly account: WalletAccount;

    /**
     * Serialized transaction, as raw bytes.
     * In a v2 transaction, a signer that hasn't signed yet has an Ed25519 typed signature of 64 zero bytes, whatever
     * its signature scheme.
     */
    readonly transaction: Uint8Array;

    /** Chain to use. */
    readonly chain?: IdentifierString;

    /** TODO: docs */
    readonly options?: SolanaSignTransactionOptions;
}

/** Output of signing a transaction. */
export interface SolanaSignTransactionOutput {
    /**
     * Signed, serialized transaction, as raw bytes.
     * Returning a transaction rather than signatures allows multisig wallets, program wallets, and other wallets that
     * use meta-transactions to return a modified, signed transaction.
     * A v2 transaction signed by a {@link SolanaTypedSignerAccount} is larger than the input, because the typed
     * signature of the account replaces an Ed25519 typed signature of 64 zero bytes.
     */
    readonly signedTransaction: Uint8Array;
}

/** Options for signing a transaction. */
export type SolanaSignTransactionOptions = {
    /** Preflight commitment level. */
    readonly preflightCommitment?: SolanaTransactionCommitment;

    /** The minimum slot that the request can be evaluated at. */
    readonly minContextSlot?: number;
};

/** Commitment level for transactions. */
export type SolanaTransactionCommitment = 'processed' | 'confirmed' | 'finalized';
