---
'@solana/wallet-standard': major
'@solana/wallet-standard-chains': major
'@solana/wallet-standard-core': major
'@solana/wallet-standard-features': major
'@solana/wallet-standard-util': major
---

Add version `2.0.0` of the Solana features, for wallets that conform to the Solana Wallet Standard 2.0 specification (`SPEC.md`), and deprecate `solana:signMessage`.

- Add `2` to `SolanaTransactionVersion`, for the v2 transaction format (SIMD-0759).
- Add `SolanaSignatureScheme` and the `solana:typedSigner` feature (`SolanaTypedSignerFeature`), which describes the accounts of a wallet as typed signers, with their signature scheme and, for ML-DSA-44, their bump.
- For a v2 transaction, the `signature` returned by `solana:signAndSendTransaction` is the transaction ID followed by 32 bytes of `0xff`.
- Deprecate `solana:signMessage` and `verifySignMessage` in favor of `solana:signOffchainMessage`. `solana:signMessage` stays Ed25519-only and has no version `2.0.0`.
- Widen `signatureType` on the outputs of `solana:signIn` and `solana:signOffchainMessage` to `SolanaSignatureScheme`.
- Add version `2` of the offchain message specification, whose signers can use different signature schemes, to `solana:signOffchainMessage` and to the `useOffchainMessage` option of `solana:signIn`.
