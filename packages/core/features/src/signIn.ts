import type { WalletAccount } from '@wallet-standard/base';
import type { SolanaSignatureScheme } from './signatureScheme.js';
import type { SolanaOffchainMessageVersion } from './signOffchainMessage.js';

/** Name of the feature. */
export const SolanaSignIn = 'solana:signIn';

/** Sign In With Solana (SIWS). Version 2 signs the SIWS text as an offchain message. */
export type SolanaSignInFeature = {
    readonly [SolanaSignIn]:
        | {
              readonly version: '2.0.0';
              readonly signIn: SolanaSignInMethodV2;
          }
        | {
              readonly version: '1.1.0';
              readonly signIn: SolanaSignInMethod;
          }
        | {
              readonly version: '1.0.0';
              /** @deprecated Raw SIWS only. Use offchain signing with version 1.1.0 or later. */
              readonly signIn: (...inputs: readonly RawSignInInput[]) => Promise<readonly SolanaSignInOutput[]>;
          };
};

/** Version 1.1.0 introduced optional offchain signing. Version 2.0.0 requires it. */
export type SolanaSignInVersion = SolanaSignInFeature[typeof SolanaSignIn]['version'];

type RawSignInInput = SolanaSignInInput & { readonly useOffchainMessage?: never };
type SignInInputV1 = SolanaSignInInput & { readonly useOffchainMessage?: { messageVersion: 1 } };

/** Version 1.1.0 supports offchain message version 1 and retains raw SIWS for compatibility. */
export type SolanaSignInMethod = {
    /** @deprecated Request an offchain message with `useOffchainMessage: { messageVersion: 1 }`. */
    (...inputs: readonly RawSignInInput[]): Promise<readonly SolanaSignInOutput[]>;
    (...inputs: readonly SignInInputV1[]): Promise<readonly SolanaSignInOutput[]>;
};

/** Sign one or more SIWS requests, each with an explicit offchain message version. */
export type SolanaSignInMethodV2 = (
    input: SolanaSignInInputV2,
    ...inputs: readonly SolanaSignInInputV2[]
) => Promise<readonly SolanaSignInOutputV2[]>;

/** Version 2 wallets must reject requests that omit `useOffchainMessage`. */
export type SolanaSignInInputV2 = SolanaSignInInput & { readonly useOffchainMessage: OffchainMessageConfig };

/** Version 2 wallets must identify the signature scheme and the signed offchain message format. */
export type SolanaSignInOutputV2 = SolanaSignInOutput & {
    readonly signatureType: SolanaSignatureScheme;
    readonly signedMessageFormat: SignedMessageFormat;
};

/** Input for signing in. */
export interface SolanaSignInInput {
    /**
     * Optional EIP-4361 Domain.
     * If not provided, the wallet must determine the Domain to include in the message.
     */
    readonly domain?: string;

    /**
     * Optional EIP-4361 Address.
     * If not provided, the wallet must determine the Address to include in the message.
     */
    readonly address?: string;

    /**
     * Optional EIP-4361 Statement.
     * If not provided, the wallet must not include Statement in the message.
     */
    readonly statement?: string;

    /**
     * Optional EIP-4361 URI.
     * If not provided, the wallet must not include URI in the message.
     */
    readonly uri?: string;

    /**
     * Optional EIP-4361 Version.
     * If not provided, the wallet must not include Version in the message.
     */
    readonly version?: string;

    /**
     * Optional EIP-4361 Chain ID.
     * If not provided, the wallet must not include Chain ID in the message.
     */
    readonly chainId?: string;

    /**
     * Optional EIP-4361 Nonce.
     * If not provided, the wallet must not include Nonce in the message.
     */
    readonly nonce?: string;

    /**
     * Optional EIP-4361 Issued At.
     * If not provided, the wallet must not include Issued At in the message.
     */
    readonly issuedAt?: string;

    /**
     * Optional EIP-4361 Expiration Time.
     * If not provided, the wallet must not include Expiration Time in the message.
     */
    readonly expirationTime?: string;

    /**
     * Optional EIP-4361 Not Before.
     * If not provided, the wallet must not include Not Before in the message.
     */
    readonly notBefore?: string;

    /**
     * Optional EIP-4361 Request ID.
     * If not provided, the wallet must not include Request ID in the message.
     */
    readonly requestId?: string;

    /**
     * Optional EIP-4361 Resources.
     * If not provided, the wallet must not include Resources in the message.
     */
    readonly resources?: readonly string[];

    /**
     * Required in version 2.0.0. Omitting this requests deprecated raw SIWS on older wallets.
     * Version 1.1.0 supports offchain message version 1. Version 2.0.0 supports both versions.
     * An account that doesn't sign with Ed25519 requires offchain message version 2.
     */
    readonly useOffchainMessage?: OffchainMessageConfig;
}

/** Output of signing in. */
export interface SolanaSignInOutput {
    /**
     * Account that was signed in.
     * The address of the account may be different from the provided input Address.
     */
    readonly account: WalletAccount;

    /**
     * Message bytes that were signed.
     * For offchain signing this includes the preamble and the UTF-8 SIWS text.
     */
    readonly signedMessage: Uint8Array;

    /**
     * Message signature produced, in the scheme given by the signature type.
     */
    readonly signature: Uint8Array;

    /**
     * Optional type of the message signature produced.
     * If not provided, the signature must be Ed25519.
     * A wallet that advertises version `2.0.0` of the feature must provide it, as the signature scheme of the account.
     */
    readonly signatureType?: SolanaSignatureScheme;

    /**
     * Optional format of the message that was signed.
     * If not provided, the message format is not specified.
     * A wallet that advertises version `2.0.0` of the feature must provide it when it signs an offchain message.
     */
    readonly signedMessageFormat?: SignedMessageFormat;
}

type OffchainMessageConfig = {
    messageVersion: SolanaOffchainMessageVersion;
};

type SignedMessageFormat = {
    kind: 'offchainMessage';
    messageVersion: SolanaOffchainMessageVersion;
};
