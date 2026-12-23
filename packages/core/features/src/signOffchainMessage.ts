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

/** Input for signing an offchain message. */
export type SolanaSignOffchainMessageInput = SolanaSignOffchainMessageInputV1 | SolanaSignOffchainMessageInputV2;

interface OffchainMessageInput {
    /** Account to sign with. Its 32-byte address must appear in `requiredSigners`. */
    readonly account: WalletAccount;

    /** Message body, encoded as UTF-8 by the wallet without normalization. */
    readonly message: string;

    /**
     * One to 255 distinct 32-byte signer addresses. The wallet sorts them lexicographically by byte.
     * For Ed25519 the address bytes are the public key. For other schemes decode the account's base58 address.
     */
    readonly requiredSigners: readonly ReadonlyUint8Array[];
}

/** Version 1 requires Ed25519 public keys for all signers. */
export interface SolanaSignOffchainMessageInputV1 extends OffchainMessageInput {
    readonly messageVersion: 1;
}

/** Version 2 supports every signature scheme and requires non-empty text without unpaired surrogates. */
export interface SolanaSignOffchainMessageInputV2 extends OffchainMessageInput {
    readonly messageVersion: 2;
}

/** Output of signing an offchain message. */
export interface SolanaSignOffchainMessageOutput {
    /**
     * Full preamble and body bytes that the wallet constructed and signed.
     * The verifier must check these bytes against the requested version, signers and message.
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
