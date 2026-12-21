import type { ReadonlyUint8Array, WalletAccount } from '@wallet-standard/base';
import type { SolanaSignatureScheme } from './signatureScheme.js';

/** Name of the feature. */
export const SolanaSignOffchainMessage = 'solana:signOffchainMessage';

/**
 * `solana:signOffchainMessage` is a feature that may be implemented by a {@link "@wallet-standard/base".Wallet}
 * to allow a dapp to request the wallet to sign offchain messages conforming to the Solana offchain message
 * signing specification. Version 1 of the specification is https://github.com/solana-foundation/SRFCs/discussions/3,
 * and version 2 is part of the [Solana Wallet Standard 2.0 specification](https://github.com/anza-xyz/wallet-standard/blob/master/SPEC.md).
 */
export type SolanaSignOffchainMessageFeature = {
    /** Name of the feature. */
    readonly [SolanaSignOffchainMessage]: {
        /** Version of the feature API. */
        readonly version: SolanaSignOffchainMessageVersion;

        /**
         * Offchain message specification versions this wallet can serialize and sign.
         */
        readonly supportedMessageVersions: readonly SolanaOffchainMessageVersion[];

        /**
         * Sign offchain messages using the account's secret key, conforming to the Solana offchain
         * message signing specification.
         *
         * @param inputs Offchain messages to sign.
         *
         * @return Results of signing offchain messages. For each message this includes the full
         * bytes the wallet constructed and signed along with the resulting signature.
         */
        readonly signOffchainMessage: SolanaSignOffchainMessageMethod;
    };
};

/**
 * Version of the feature.
 * A wallet advertising version 2.0.0 conforms to the [Solana Wallet Standard 2.0 specification](https://github.com/anza-xyz/wallet-standard/blob/master/SPEC.md).
 */
export type SolanaSignOffchainMessageVersion = '1.0.0' | '2.0.0';

/**
 * Offchain message specification version.
 *
 * - `1` requires signatures from Ed25519 signers only.
 * - `2` is version 1 with signers of any signature scheme, identified by their addresses.
 */
export type SolanaOffchainMessageVersion = 1 | 2;

/**
 * Signs one or more offchain messages, returning for each the full bytes the wallet constructed and signed
 * along with the resulting signature.
 *
 * @param inputs Offchain messages to sign.
 *
 * @return Results of signing offchain messages.
 */
export type SolanaSignOffchainMessageMethod = (
    ...inputs: readonly SolanaSignOffchainMessageInput[]
) => Promise<readonly SolanaSignOffchainMessageOutput[]>;

/**
 * Input for signing an offchain message.
 * Discriminated on `messageVersion` to enforce version-specific fields at the type level.
 */
export type SolanaSignOffchainMessageInput = SolanaSignOffchainMessageInputV1 | SolanaSignOffchainMessageInputV2;

/** Input for signing a version 1 offchain message. */
export interface SolanaSignOffchainMessageInputV1 {
    /** Offchain message specification version. */
    readonly messageVersion: 1;

    /**
     * Account to use.
     * Its public key must appear in `requiredSigners`.
     * An account that doesn't sign with Ed25519 can't sign a version 1 offchain message.
     */
    readonly account: WalletAccount;

    /**
     * UTF-8 message body, as string.
     * The wallet must encode this as UTF-8 using the [WHATWG TextEncoder Standard](https://encoding.spec.whatwg.org/#interface-textencoder)
     */
    readonly message: string;

    /**
     * Required signer public keys, 32 bytes each.
     * The wallet sorts these lexicographically and rejects duplicates internally to produce the
     * canonical preamble required by the specification.
     * Must be non-empty and must contain the public key of `account`.
     */
    readonly requiredSigners: readonly WalletAccount['publicKey'][];
}

/** Input for signing a version 2 offchain message. */
export interface SolanaSignOffchainMessageInputV2 {
    /** Offchain message specification version. */
    readonly messageVersion: 2;

    /**
     * Account to use.
     * Its address must appear in `requiredSigners`.
     */
    readonly account: WalletAccount;

    /**
     * UTF-8 message body, as string.
     * The wallet must encode this as UTF-8 using the [WHATWG TextEncoder Standard](https://encoding.spec.whatwg.org/#interface-textencoder)
     * Must be non-empty and must not have an unpaired surrogate.
     */
    readonly message: string;

    /**
     * Required signer addresses, 32 bytes each, 255 at most.
     * The address of an Ed25519 signer is its public key. The address of a signer of any other scheme is the 32 bytes
     * that the `address` of its account encodes, not its `publicKey`.
     * The wallet sorts these lexicographically and rejects duplicates internally to produce the
     * canonical preamble required by the specification.
     * Must be non-empty and must contain the address of `account`.
     */
    readonly requiredSigners: readonly ReadonlyUint8Array[];
}

/** Output of signing an offchain message. */
export interface SolanaSignOffchainMessageOutput {
    /**
     * Full preamble and body bytes that the wallet constructed and signed.
     * Returned verbatim so the verifier can validate the signature without rebuilding the preamble.
     */
    readonly signedOffchainMessage: ReadonlyUint8Array;

    /**
     * Message signature produced, in the scheme given by the signature type.
     */
    readonly signature: ReadonlyUint8Array;

    /**
     * Optional type of the message signature produced.
     * If not provided, the signature must be Ed25519.
     * A wallet that advertises version `2.0.0` of the feature must provide it, as the signature scheme of the account.
     */
    readonly signatureType?: SolanaSignatureScheme;
}
