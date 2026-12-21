import type { WalletAccount } from '@wallet-standard/base';

/**
 * Signature scheme of a signer, as defined by
 * [SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md).
 *
 * - `'ed25519'` is scheme `0x00`. The address of the signer is its public key.
 * - `'ml-dsa-44'` is scheme `0x01`. The address of the signer is derived from its public key.
 */
export type SolanaSignatureScheme = 'ed25519' | 'ml-dsa-44';

/**
 * Account of a signer that uses a signature scheme other than Ed25519.
 *
 * The `address` of the account is not the encoding of its `publicKey`. The `publicKey` is the public key of the
 * signature scheme (1,312 bytes for ML-DSA-44), and the `address` is the program derived address of the System Program
 * for the seeds `"typed-signer"`, the scheme identifier, the SHA-256 hash of the `publicKey`, and the `bump`.
 *
 * The account can only sign v2 transactions. Its typed signature carries the bump and the public key along with the
 * signature, and takes 3,734 bytes of the transaction for ML-DSA-44.
 */
export interface SolanaTypedSignerAccount extends WalletAccount {
    /** Signature scheme of the account. */
    readonly signatureScheme: Exclude<SolanaSignatureScheme, 'ed25519'>;

    /** Bump used to derive the `address` of the account, from 0 to 255. */
    readonly bump: number;
}
