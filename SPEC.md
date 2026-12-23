# Solana Wallet Standard 2.0

Status: draft for discussion.

This document specifies version `2.0.0` of the Solana features of the Wallet Standard. Version `2.0.0` adds signers that don't use Ed25519, starting with ML-DSA-44, to transactions, sign-in and offchain messages. It deprecates `solana:signMessage` and raw Sign In With Solana (SIWS). Version `2.0.0` uses offchain messages for both message signing and sign-in.

The key words "MUST", "MUST NOT", "SHOULD", "SHOULD NOT" and "MAY" are to be interpreted as described in [RFC 2119](https://www.ietf.org/rfc/rfc2119.txt) and [RFC 8174](https://www.ietf.org/rfc/rfc8174.txt).

## Dependencies

| Document | Defines | Status |
| --- | --- | --- |
| [SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md) | v2 transactions, typed signatures, typed signer addresses | Idea |
| [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) | ML-DSA-44 | Final |
| [sRFC 19](https://github.com/solana-foundation/SRFCs/discussions/19) | Transaction IDs | Draft |
| [RPC proposal 0067](https://github.com/solana-rpc/specs/pull/120) | Transaction lookup keys | Open |
| [sRFC 38](https://github.com/solana-foundation/SRFCs/discussions/3) | Offchain message version 1 | In use |

Where this document and SIMD-0759 disagree about transactions, SIMD-0759 is authoritative.

## Conformance

A wallet conforms to this specification for a feature when it advertises version `2.0.0` of that feature. A wallet MAY advertise version `2.0.0` of some features and an earlier version of others.

A wallet that advertises an earlier version of a feature is not bound by this document for that feature, and an app MUST NOT rely on the behavior described here when using it.

Two sets of rules bind a wallet that advertises version `2.0.0` of any feature, whichever feature that is: the rules for [accounts](#accounts) and the rules for [`solana:signMessage`](#solanasignmessage).

This document also specifies version `1.0.0` of `solana:typedSigner`, a feature that is new in it.

## Signature schemes

| `SolanaSignatureScheme` | SIMD-0759 scheme | Public key | Signature | Address |
| --- | --- | --- | --- | --- |
| `'ed25519'` | `0x00` | 32 bytes | 64 bytes | The public key |
| `'ml-dsa-44'` | `0x01` | 1,312 bytes | 2,420 bytes | Derived from the public key |

An ML-DSA-44 signature in this document is always the output of `ML-DSA.Sign` (Algorithm 2 of FIPS 204), and is verified with `ML-DSA.Verify` (Algorithm 3). The pre-hashed variant, HashML-DSA, MUST NOT be used.

### Signing context

Every ML-DSA-44 signature defined by this document, over a transaction or over an offchain message, MUST be produced and verified with the 32-byte address of the signer as the context string `ctx`:

```text
signature = ML-DSA.Sign(private_key, bytes_to_sign, ctx = address)
valid     = ML-DSA.Verify(public_key, bytes_to_sign, signature, ctx = address)
```

A wallet MUST only sign two kinds of bytes with an ML-DSA-44 key: the message of a v2 transaction, and a version 2 offchain message. The first starts with the byte `0x82` and the second with `0xff`, so a signature over one is never a valid signature over the other, even though both use the same context.

## Accounts

A typed signer is a signer with a signature scheme, as SIMD-0759 defines it. Ed25519 is one of the schemes, and an Ed25519 account can sign a transaction of any version, v2 included.

A wallet describes its accounts as typed signers with the `solana:typedSigner` feature. The feature, not the account, carries the scheme and the bump, so that they reach the app even through libraries that copy only the known properties of a `WalletAccount`. The `features` of an account are one of those properties.

### `solana:typedSigner`

```ts
{
    version: '1.0.0';
    supportedSignatureSchemes: readonly SolanaSignatureScheme[];
    getTypedSigner(address: string): SolanaTypedSigner | undefined;
}
```

`SolanaTypedSigner` has the `signatureScheme`, `address` and `publicKey` of the signer, and a `bump` when the scheme is not Ed25519.

- A wallet MUST provide `solana:typedSigner` and list it in the `features` of every account of a scheme other than Ed25519.
- A wallet SHOULD list it in the `features` of every Ed25519 account.
- `supportedSignatureSchemes` MUST include the scheme of every account of the wallet that lists the feature.
- `getTypedSigner` MUST return synchronously. For the `address` of an account that lists the feature, it MUST return the typed signer of that account, whose `address` is the `address` of the account and whose `publicKey` has the bytes of the `publicKey` of the account. For any other address, it MUST return `undefined`.

An app reads the typed signer of an account that lists `solana:typedSigner` from the `solana:typedSigner` feature of the wallet of the account, by the `address` of the account. The app looks it up by address because a library can hand the app a copy of the account.

- An app MUST NOT use an account that lists `solana:typedSigner` when `getTypedSigner` returns `undefined` for its address, or returns a typed signer whose `address` or `publicKey` isn't the one of the account.
- An app MUST treat an account that doesn't list `solana:typedSigner` as an Ed25519 account only if its `publicKey` is 32 bytes and encodes to its `address`. The app MUST NOT use any other account that doesn't list it.

### Ed25519 accounts

The `publicKey` of an Ed25519 account is 32 bytes and its `address` is the base58 encoding of its `publicKey`, unchanged from earlier versions. Its typed signer has no `bump`.

### ML-DSA-44 accounts

| Property | Value |
| --- | --- |
| `address` | Base58 encoding of the 32-byte typed signer address |
| `publicKey` | The 1,312-byte public key, in the encoding of FIPS 204 |
| `features` | Includes `solana:typedSigner` |

| Property of the typed signer | Value |
| --- | --- |
| `signatureScheme` | `'ml-dsa-44'` |
| `address` | The `address` of the account |
| `publicKey` | The `publicKey` of the account |
| `bump` | Bump used to derive the address, an integer from 0 to 255 |

The typed signer address is the one that SIMD-0759 defines for schemes other than Ed25519:

```text
address = sha256(
    "typed-signer" ||
    scheme ||
    sha256(public_key) ||
    bump ||
    SYSTEM_PROGRAM_ID ||
    "ProgramDerivedAddress"
)
```

where `||` is byte concatenation and:

- `"typed-signer"` and `"ProgramDerivedAddress"` are their ASCII bytes, 12 and 21 of them, with no length prefix and no terminator.
- `scheme` is the byte `0x01`, and `bump` is one byte.
- `sha256(public_key)` is the 32-byte digest of the 1,312-byte public key.
- `SYSTEM_PROGRAM_ID` is the address of the System Program, 32 zero bytes.

The address MUST be off-curve. An address is on-curve if and only if its 32 bytes decompress as a compressed Edwards-Y point, which is the check that rejects a program derived address. The order of the point plays no part in it.

- A wallet MUST only expose an ML-DSA-44 account whose `address`, `publicKey` and typed signer `bump` satisfy this derivation, with an address that is off-curve.
- A wallet SHOULD use the canonical bump: the first bump, counting down from 255 to 0, that yields an off-curve address.
- An app MUST accept any bump for which the derivation yields the address of the account. It MUST NOT require the canonical bump.
- A wallet MUST advertise version `2.0.0` of every feature specified by this document that an ML-DSA-44 account lists in its `features`.
- A wallet SHOULD derive the ML-DSA-44 key of an account from a 32-byte seed as SIMD-0759 recommends, so that a seed restores to the same address in another wallet:

```text
xi = sha256("solana-ml-dsa-44-key-derive-v1" || seed)
(public_key, private_key) = ML-DSA.KeyGen_internal(xi)
```

An app MUST NOT derive the address of an account from its `publicKey`, or its `publicKey` from its address, without knowing its scheme.

## Transactions

This section applies to `solana:signTransaction`, `solana:signAndSendTransaction` and `solana:signAndSendAllTransactions`.

### Advertising

- `supportedTransactionVersions` MUST include `2`.

### Input

An app serializes a v2 transaction as SIMD-0759 defines it. For every required signer that hasn't signed yet, whatever its scheme, the app MUST write the typed signature `0x00` followed by 64 zero bytes.

A typed signature takes 65 bytes for Ed25519 and 3,734 bytes for ML-DSA-44. Signing with an ML-DSA-44 account therefore grows the transaction by 3,669 bytes, and the app MUST leave that room under the transaction size limit of the chain for every ML-DSA-44 signer.

### Signing

To sign a v2 transaction in which the account is a required signer, a wallet:

1. MUST sign the message of the transaction, the bytes from the version byte up to the typed signatures.
2. MUST replace the typed signature of the account with:
    - `0x00 || signature` for an Ed25519 account.
    - `0x01 || bump || public_key || signature` for an ML-DSA-44 account.
3. MUST leave the typed signatures of the other signers unchanged.

A wallet SHOULD NOT change the message of a transaction that another signer has signed. A wallet that does MUST reset the typed signature of every other signer to `0x00` followed by 64 zero bytes, because those signatures are no longer valid.

A wallet MUST reject a legacy, v0 or v1 transaction when the account is an ML-DSA-44 account. Only v2 transactions carry typed signatures. An Ed25519 account signs a transaction of any version.

An account of either scheme can be the fee payer of a v2 transaction, or any other signer of it.

### Output of signing and sending

`signature` in the output of `solana:signAndSendTransaction` and `solana:signAndSendAllTransactions` is the key that the transaction can be looked up by, as 64 bytes:

| Transaction version | `signature` |
| --- | --- |
| Legacy, v0, v1 | The first signature of the transaction |
| v2 | The 32-byte transaction ID followed by 32 bytes of `0xff` |

The transaction ID of a v2 transaction is the message hash of sRFC 19, `BLAKE3("solana-tx-message-v1" || message)`, whatever the scheme of its first signer.

## Messages

`solana:signOffchainMessage` is the feature that signs messages for accounts of every scheme. An ML-DSA-44 account signs a message only as a version 2 offchain message.

- A wallet MUST provide `signatureType` in every output of `solana:signIn` and `solana:signOffchainMessage`, set to the scheme of the account that signed. An app MUST reject an output whose `signatureType` isn't the scheme of the account.
- `signature` is the signature alone: 64 bytes for Ed25519 and 2,420 bytes for ML-DSA-44. The public key and bump of an ML-DSA-44 signer are not part of it. An app reads them from the typed signer of the account.

### `solana:signMessage`

`solana:signMessage` is deprecated. It has no version `2.0.0`, and it signs arbitrary bytes with Ed25519 only.

A wallet that advertises version `2.0.0` of any feature:

- MUST NOT list `solana:signMessage` in the `features` of an ML-DSA-44 account.
- MAY keep offering an earlier version of it for Ed25519 accounts.
- MUST reject a `solana:signMessage` input whose `message` starts with the 16-byte signing domain of offchain messages, or parses as the message of a transaction of any version. An app asks for those signatures through `solana:signOffchainMessage` and the transaction features, where the wallet applies the rules of this document to what it signs.

An app SHOULD use `solana:signOffchainMessage` instead. Its UTF-8 body and standard preamble let a hardware wallet recognize the request and apply its own display and signing limits.

### `solana:signIn`

Signing raw SIWS text without an offchain preamble is deprecated. This includes all sign-ins with version `1.0.0` and requests that omit `useOffchainMessage` with version `1.1.0`.

Apps SHOULD use `solana:signIn` with `useOffchainMessage: { messageVersion: 1 }` on version `1.1.0` wallets. Version `2.0.0` wallets MUST reject a sign-in request without `useOffchainMessage`. An app MUST NOT fall back to raw SIWS when it requested an offchain message.

The address in the sign-in message is the `address` of the account, which for an ML-DSA-44 account is its typed signer address.

A wallet MUST reject an input whose `domain` isn't the domain of the app that makes the request.

The wallet MUST build an offchain message of the requested `messageVersion` whose content is the sign-in message and whose only required signer is the account, and return it as `signedMessage`.

- A wallet MUST support `messageVersion` `1` and `2`.
- A wallet MUST set `signedMessageFormat` to `{ kind: 'offchainMessage', messageVersion }` in the output.
- When the account is an ML-DSA-44 account, a wallet MUST reject an input that requests `messageVersion` `1`.
- When the input has no `address` and the wallet chooses the account, it MUST choose one that can sign the requested format, and reject the input only if it has none.
- An app SHOULD request `messageVersion` `2`, which an account of either scheme can sign.

To verify a sign-in, an app MUST check that `signedMessageFormat` matches the requested offchain message version. The following checks apply to both versions.

1. The app MUST check that the version byte matches the request, that the only signer address of `signedMessage` is the address of `account`, and that the signature verifies for that account under [sRFC 38](https://github.com/solana-foundation/SRFCs/discussions/3) for version 1 or [Verification](#verification) for version 2.
2. The app MUST parse the content of `signedMessage` as a sign-in message, and check that its address is the `address` of `account` and that its other fields are the ones the app asked for.

### `solana:signOffchainMessage`

`supportedMessageVersions` MUST include `1` and `2`.

For an input of `messageVersion` `2`, a wallet:

1. MUST reject the input if `requiredSigners` is empty, has more than 255 entries, has an entry that isn't 32 bytes, or has two equal entries.
2. MUST reject the input if the 32-byte address of `account` is not in `requiredSigners`.
3. MUST reject the input if `message` is empty, or isn't a well-formed string because it has an unpaired surrogate.
4. MUST build the version 2 offchain message below from the sorted `requiredSigners` and the UTF-8 encoding of `message`, and return it as `signedOffchainMessage`. The wallet encodes `message` as it is: it doesn't normalize it, and doesn't add or remove a byte order mark.
5. MUST sign `signedOffchainMessage` with the account.

A wallet MUST reject an input of `messageVersion` `1` when the account is an ML-DSA-44 account. The signers of a version 1 message are Ed25519 public keys.

For an input of either version, a wallet MUST reject a `message` that starts with a line of the form `<domain> wants you to sign in with your Solana account:` unless `<domain>` is the domain of the app that makes the request. A sign-in signed as an offchain message and a plain offchain message with the same content are the same bytes, so without this rule one app could ask for a signature that signs the user in to another.

A wallet MAY reject a message that is longer than it can show or sign.

#### Several signers

An app that needs the signatures of several signers asks each account to sign, with the same `message` and `requiredSigners` in every input. The accounts of one wallet can sign as several inputs of one call. The accounts of different wallets take one call to each wallet.

Every output has the same `signedOffchainMessage` bytes. The app MUST verify each output as [Verification](#verification) describes, and MUST NOT treat the message as signed until it is fully signed.

The signers can be of different schemes. Every wallet that signs has to advertise version `2.0.0` of the feature, the wallet of an Ed25519 signer included.

## Offchain message version 2

Version 2 has the layout of version 1 of sRFC 38. It differs in its version byte, in identifying a required signer by its 32-byte address instead of its Ed25519 public key, so that a signer of any scheme can be required, and in not allowing empty content. For an Ed25519 signer the address and the public key are the same bytes.

### Message

| Field | Size | Value |
| --- | --- | --- |
| Signing domain | 16 bytes | `\xffsolana offchain`, in hex `ff736f6c616e61206f6666636861696e` |
| Version | 1 byte | `0x02` |
| Signer count | 1 byte | From 1 to 255 |
| Signer addresses | 32 bytes each | The addresses of the required signers |
| Content | The rest | UTF-8 text |

- The signer addresses MUST be free of duplicates.
- The signer addresses MUST be in ascending order by unsigned byte-wise comparison of their 32 bytes, not of their base58 encodings.
- The content MUST be well-formed UTF-8 and MUST NOT be empty. It is not normalized, and a byte order mark is part of the content like any other character.

A message is at least 51 bytes. This document sets no maximum length, and an implementation MAY reject a message that is longer than it can handle.

### Decoding

A decoder MUST reject bytes that:

- are shorter than 51 bytes;
- don't start with the signing domain;
- have a version other than `0x02`;
- have a signer count of 0;
- are too short to hold the signer addresses and one byte of content;
- have a signer address that isn't greater than the one before it, which covers duplicates;
- have content that isn't well-formed UTF-8.

### Signatures

The required signers of one message can use different schemes. Each signs the whole message, from the signing domain to the end of the content, with its own scheme:

- An Ed25519 signer produces an Ed25519 signature.
- An ML-DSA-44 signer produces an ML-DSA-44 signature with its address as the context string.

The message doesn't say which scheme a signer uses, and doesn't need to. An address belongs to one scheme only: an Ed25519 address is a point on the curve, and a typed signer address is off the curve and commits to its scheme.

### Verification

A signature is verified for one signer. The verifier needs:

- the message that was signed;
- the address of the signer;
- the scheme of the signer, and for an ML-DSA-44 signer its bump and public key;
- the signature.

An app reads the address, scheme, bump and public key from the typed signer of the account that it asked to sign. The verifier:

1. MUST decode the message as [Decoding](#decoding) describes, and MUST check that it is, byte for byte, the message it expects. An app builds the message it expects from the content and the signer addresses that it asked for.
2. MUST check that the address of the signer is one of the signer addresses of the message.
3. For an Ed25519 signer, MUST check that the signature is 64 bytes, and verify it with the address of the signer as the public key. It MUST reject a public key or a signature that isn't canonically encoded, and a public key of small order, for which one signature is valid for every message.
4. For an ML-DSA-44 signer, MUST check that the public key is 1,312 bytes and the signature 2,420 bytes, derive the typed signer address from the scheme, bump and public key, check that it is off-curve and equal to the address of the signer, and verify the signature with the public key and that address as the context string.

A signature counts for the address of its signer and for no other. Step 4 compares the derived address with the address of the signer, not with every signer address of the message, so a signature can't stand in for another required signer.

A message is fully signed when every one of its signer addresses has a signature that passes these steps, over the same message bytes.

### Envelope

The envelope of sRFC 38 holds one 64-byte signature per signer and can't hold the signature of an ML-DSA-44 signer. This version defines no envelope. A wallet returns each signature on its own.

A verifier that didn't ask for the signatures, such as a server that verifies a sign-in or a co-signer on another device, has no account to read. Whoever hands it the message has to hand it, for each signer, the scheme and the signature, and for an ML-DSA-44 signer the bump and public key.

## Verification helpers

`@solana/wallet-standard-util` exports `verifySignOffchainMessage` and `verifySignIn`. Both accept the original request, the wallet response and the typed signer for the signing account. Omit the third argument for an account that does not list `solana:typedSigner`.

```ts
import { verifySignOffchainMessage } from '@solana/wallet-standard-util';

const { account } = input;
const signer = account.features.includes('solana:typedSigner')
    ? wallet.features['solana:typedSigner']?.getTypedSigner(account.address)
    : undefined;
const valid = verifySignOffchainMessage(input, output, signer);
```

This verifies one signature. For multiple signers, check one output per required address against the same message and signer set. For sign-in, use `verifySignIn(input, output, signer)` with the signer for `output.account`. Supply the expected domain and nonce, check the time limits and consume the nonce after a successful sign-in.

The helpers accept missing signature and format metadata for version 1 messages to support earlier wallets. When requesting a version 1 message through a version `2.0.0` feature, the app must also check that the wallet supplied the required metadata.

## Test vectors

### Typed signer address

```text
scheme             0x01 (ML-DSA-44)
public_key         1,312 bytes, where byte i is i mod 256
sha256(public_key) 0305c2e8771f9da8bdea86947336b21ff9475fa343831b72edcc36c8e6396a8a
bump               254 (canonical)
address            G78e5mFTLbMrH38X2Q1UgdpWi1GUwCi5mBWEZhq17E7j
address, hex       e0716d34cacf040a5fa7a8740a3afe96956b2910f30a4a7e2184b3c1a5c6c84a
```

### Offchain message version 2

The message with the address above as its only signer and the content `Hello, world!`, 63 bytes:

```text
ff736f6c616e61206f6666636861696e
02
01
e0716d34cacf040a5fa7a8740a3afe96956b2910f30a4a7e2184b3c1a5c6c84a
48656c6c6f2c20776f726c6421
```

### Signatures

[`test-vectors/offchain-message-v2.json`](test-vectors/offchain-message-v2.json) has the signatures of two signers over three version 2 offchain messages with the content `Hello, world!`.

| Signer | Seed | Address | Bump |
| --- | --- | --- | --- |
| Ed25519 | 32 bytes of `0x01` | `AKnL4NNf3DGWZJS6cPknBuEGnVsV4A4m5tgebLHaRSZ9` | |
| ML-DSA-44 | 32 bytes of `0x02` | `Cnbr6hE4vrzQ4qKEJvHpUERPiDBKDE1EfWBtG7yX6K7E` | 254 |

| Message | Signer addresses | Size |
| --- | --- | --- |
| 1 | The Ed25519 signer | 63 bytes |
| 2 | The ML-DSA-44 signer | 63 bytes |
| 3 | The Ed25519 signer, then the ML-DSA-44 signer | 95 bytes |

The ML-DSA-44 key is derived from its seed as SIMD-0759 recommends. Its signatures are the deterministic variant of `ML-DSA.Sign`, with 32 zero bytes as `rnd`, so that they can be reproduced. A wallet that signs with the hedged variant produces other signatures, which verify the same way.

## Open questions

- **Connecting.** `standard:connect` has no way for an app to say that it understands ML-DSA-44 accounts. An app that predates this document will receive an account that it can't build a transaction for.
- **Typed signer lookup.** An app needs the wallet of an account to read its typed signer. Code that receives an account without its wallet can tell that the account is a typed signer, but can't read its scheme or bump.
- **Key derivation.** SIMD-0759 derives an ML-DSA-44 key from a 32-byte seed, and doesn't say where a wallet gets that seed from a recovery phrase. Two wallets restore the same address only if they agree.
- **Envelope.** An envelope for version 2 offchain messages has to carry signatures of different lengths, with the bump and public key of ML-DSA-44 signers. A candidate is a signature count, then one typed signature of SIMD-0759 for each signer address in order, then the message. A decoder has to tell it from the envelope of sRFC 38, which starts with a signature count too.
- **Co-signers on earlier versions.** A version 2 message with several signers needs every wallet that signs to advertise version `2.0.0` of `solana:signOffchainMessage`. An Ed25519 signer whose wallet doesn't can't take part.
- **Sign-in and plain messages.** The rule that keeps an offchain message from standing in for a sign-in depends on the wallet recognizing the first line of a sign-in message. A marker in the offchain message that only `solana:signIn` produces would not.
- **Transaction IDs.** sRFC 19 and RPC proposal 0067 are not final. Two experimental SDK branches disagree on the form: Kit returns the 64-byte lookup key that this document uses, and web3.js returns the 32-byte ID.
