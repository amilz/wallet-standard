/**
 * Signature scheme of a signer, as defined by
 * [SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md).
 *
 * - `'ed25519'` is scheme `0x00`. The address of the signer is its public key.
 * - `'ml-dsa-44'` is scheme `0x01`. The address of the signer is derived from its public key.
 */
export type SolanaSignatureScheme = 'ed25519' | 'ml-dsa-44';
