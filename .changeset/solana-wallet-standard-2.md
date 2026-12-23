---
'@solana/wallet-standard': major
'@solana/wallet-standard-chains': major
'@solana/wallet-standard-core': major
'@solana/wallet-standard-features': major
'@solana/wallet-standard-util': major
---

Add version `2.0.0` of the Solana features, for wallets that conform to the Solana Wallet Standard 2.0 specification (`SPEC.md`), and deprecate `solana:signMessage` and raw Sign In With Solana (SIWS).

- Add `2` to `SolanaTransactionVersion`, for the v2 transaction format (SIMD-0759).
- Add `SolanaSignatureScheme` and the `solana:typedSigner` feature (`SolanaTypedSignerFeature`), which describes the accounts of a wallet as typed signers, with their signature scheme and, for ML-DSA-44, their bump.
- For a v2 transaction, the `signature` returned by `solana:signAndSendTransaction` is the transaction ID followed by 32 bytes of `0xff`.
- Deprecate `solana:signMessage`, `verifySignMessage` and `verifyMessageSignature` in favor of `solana:signOffchainMessage` and `verifySignOffchainMessage`. `solana:signMessage` stays Ed25519-only and has no version `2.0.0`.
- Widen `signatureType` on the outputs of `solana:signIn` and `solana:signOffchainMessage` to `SolanaSignatureScheme`.
- Add version `2` of the offchain message specification, whose signers can use different signature schemes, to `solana:signOffchainMessage` and to the `useOffchainMessage` option of `solana:signIn`.
- Use `useOffchainMessage: { messageVersion: 1 }` for `solana:signIn` version `1.1.0`. Version `2.0.0` requires `useOffchainMessage` and supports both message versions. Only raw SIWS is deprecated.
- Add `verifySignOffchainMessage` and extend `verifySignIn` to verify version 1 and 2 offchain messages. Pass the result of `getTypedSigner(account.address)` for accounts that list `solana:typedSigner`.
- Require Node.js 22.12 or later for the utility package so CommonJS can load the ESM dependencies used for ML-DSA-44.
