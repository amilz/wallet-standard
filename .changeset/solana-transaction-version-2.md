---
'@solana/wallet-standard-features': minor
---

Add `2` to `SolanaTransactionVersion`, allowing wallets to advertise support for the v2 transaction format (SIMD-0759) and dapps to observe it. For a v2 transaction, the `signature` returned by `solana:signAndSendTransaction` is the transaction ID (message hash) followed by 32 bytes of `0xff`.
