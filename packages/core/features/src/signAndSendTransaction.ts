import type { IdentifierString } from '@wallet-standard/base';
import type { SolanaSignatureScheme } from './signatureScheme.js';
import type {
    SolanaSignTransactionInput,
    SolanaSignTransactionOptions,
    SolanaTransactionCommitment,
    SolanaTransactionVersion,
} from './signTransaction.js';

/** Name of the feature. */
export const SolanaSignAndSendTransaction = 'solana:signAndSendTransaction';

/** TODO: docs */
export type SolanaSignAndSendTransactionFeature = {
    /** Name of the feature. */
    readonly [SolanaSignAndSendTransaction]: {
        /** Version of the feature API. */
        readonly version: SolanaSignAndSendTransactionVersion;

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
         * @param inputs Inputs for signing and sending transactions.
         *
         * @return Outputs of signing and sending transactions.
         */
        readonly signAndSendTransaction: SolanaSignAndSendTransactionMethod;
    };
};

/**
 * Version of the feature.
 * A wallet advertising version 2.0.0 conforms to the [Solana Wallet Standard 2.0 specification](https://github.com/anza-xyz/wallet-standard/blob/master/SPEC.md).
 */
export type SolanaSignAndSendTransactionVersion = '1.0.0' | '2.0.0';

/** TODO: docs */
export type SolanaSignAndSendTransactionMethod = (
    ...inputs: readonly SolanaSignAndSendTransactionInput[]
) => Promise<readonly SolanaSignAndSendTransactionOutput[]>;

/** Input for signing and sending a transaction. */
export interface SolanaSignAndSendTransactionInput extends SolanaSignTransactionInput {
    /** Chain to use. */
    readonly chain: IdentifierString;

    /** TODO: docs */
    readonly options?: SolanaSignAndSendTransactionOptions;
}

/** Output of signing and sending a transaction. */
export interface SolanaSignAndSendTransactionOutput {
    /**
     * Key to look the transaction up by, as 64 raw bytes.
     * For a legacy, v0 or v1 transaction, this is the first signature of the transaction.
     * For a v2 transaction, this is the 32-byte transaction ID followed by 32 bytes of `0xff`, where the transaction
     * ID is the message hash defined by [sRFC 19](https://github.com/solana-foundation/SRFCs/discussions/19).
     */
    readonly signature: Uint8Array;
}

/** Options for signing and sending a transaction. */
export type SolanaSignAndSendTransactionOptions = SolanaSignTransactionOptions & {
    /** Desired commitment level. If provided, confirm the transaction after sending. */
    readonly commitment?: SolanaTransactionCommitment;

    /** Disable transaction verification at the RPC. */
    readonly skipPreflight?: boolean;

    /** Maximum number of times for the RPC node to retry sending the transaction to the leader. */
    readonly maxRetries?: number;
};
