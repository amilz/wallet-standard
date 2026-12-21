---
'@solana/wallet-standard': major
'@solana/wallet-standard-chains': major
'@solana/wallet-standard-core': major
'@solana/wallet-standard-features': major
'@solana/wallet-standard-util': major
'@solana/wallet-standard-wallet-adapter': major
'@solana/wallet-standard-wallet-adapter-base': major
'@solana/wallet-standard-wallet-adapter-react': major
---

Add version `2.0.0` of every Solana feature, for wallets that conform to the Solana Wallet Standard 2.0 specification (`SPEC.md`).

- Add `2` to `SolanaTransactionVersion`, for the v2 transaction format (SIMD-0759).
- Add `SolanaSignatureScheme` and `SolanaTypedSignerAccount`, for accounts that sign with ML-DSA-44, and `supportedSignatureSchemes` on the transaction signing features.
- For a v2 transaction, the `signature` returned by `solana:signAndSendTransaction` is the transaction ID followed by 32 bytes of `0xff`.
- Widen `signatureType` on the outputs of `solana:signMessage`, `solana:signIn` and `solana:signOffchainMessage` to `SolanaSignatureScheme`.
- Add version `2` of the offchain message specification to `solana:signOffchainMessage` and to the `useOffchainMessage` option of `solana:signIn`.
