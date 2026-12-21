import type { WalletAccount } from '@wallet-standard/base';
import type { SolanaSignatureScheme, SolanaTypedSignerAccount } from './signatureScheme.js';

/** Name of the feature. */
export const SolanaSignMessage = 'solana:signMessage';

/** TODO: docs */
export type SolanaSignMessageFeature = {
    /** Name of the feature. */
    readonly [SolanaSignMessage]: {
        /** Version of the feature API. */
        readonly version: SolanaSignMessageVersion;

        /** Sign messages (arbitrary bytes) using the account's secret key. */
        readonly signMessage: SolanaSignMessageMethod;
    };
};

/**
 * Version of the feature.
 * A wallet advertising version 2.0.0 conforms to the [Solana Wallet Standard 2.0 specification](https://github.com/anza-xyz/wallet-standard/blob/master/SPEC.md).
 */
export type SolanaSignMessageVersion = '2.0.0' | '1.1.0' | '1.0.0';

/** TODO: docs */
export type SolanaSignMessageMethod = (
    ...inputs: readonly SolanaSignMessageInput[]
) => Promise<readonly SolanaSignMessageOutput[]>;

/** Input for signing a message. */
export interface SolanaSignMessageInput {
    /** Account to use. */
    readonly account: WalletAccount;

    /** Message to sign, as raw bytes. */
    readonly message: Uint8Array;
}

/** Output of signing a message. */
export interface SolanaSignMessageOutput {
    /**
     * Message bytes that were signed.
     * The wallet may prefix or otherwise modify the message before signing it.
     */
    readonly signedMessage: Uint8Array;

    /**
     * Message signature produced, in the scheme given by the signature type.
     */
    readonly signature: Uint8Array;

    /**
     * Optional type of the message signature produced.
     * If not provided, the signature must be Ed25519.
     * It must be provided, and be the signature scheme of the account, when the account is a
     * {@link SolanaTypedSignerAccount}.
     */
    readonly signatureType?: SolanaSignatureScheme;
}
