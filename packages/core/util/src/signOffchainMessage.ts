import { ed25519 } from '@noble/curves/ed25519';
import { sha256 } from '@noble/hashes/sha2.js';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { getAddressDecoder, isOffCurveAddress } from '@solana/addresses';
import type {
    SolanaSignOffchainMessageInput,
    SolanaSignOffchainMessageOutput,
    SolanaTypedSigner,
} from '@solana/wallet-standard-features';
import { addressMatchesPublicKey, bytesEqual, copyBytes } from './util.js';

const encoder = new TextEncoder();
const signingDomain = new Uint8Array([0xff, ...encoder.encode('solana offchain')]);

/**
 * Verify one wallet signature against the requested message, version, signer set and account.
 * For accounts listing `solana:typedSigner`, pass the result of `getTypedSigner(account.address)`.
 * For a message with several signers, verify a separate output for every required address.
 */
export function verifySignOffchainMessage(
    input: SolanaSignOffchainMessageInput,
    output: SolanaSignOffchainMessageOutput,
    typedSigner?: SolanaTypedSigner
): boolean {
    const { account, message, messageVersion, requiredSigners } = input;
    const signed = copyBytes(output.signedOffchainMessage);
    if (!signed || typeof message !== 'string') return false;
    // In Unicode mode the range matches lone surrogates, leaving valid pairs intact.
    if (messageVersion === 2 && (!message || /[\uD800-\uDFFF]/u.test(message))) return false;

    const { address, features, publicKey } = account;
    const content = getOffchainMessageContent(signed, messageVersion, address, requiredSigners);
    return (
        !!content &&
        bytesEqual(content, encoder.encode(message)) &&
        verifyOffchainSignature({ address, features, publicKey }, signed, output, typedSigner)
    );
}

/** @internal Verify a signature after checking the preamble, signer membership and content. */
export function verifyOffchainSignature(
    {
        address,
        features,
        publicKey,
    }: Pick<SolanaSignOffchainMessageInput['account'], 'address' | 'features' | 'publicKey'>,
    signed: Uint8Array,
    { signature, signatureType }: Pick<SolanaSignOffchainMessageOutput, 'signature' | 'signatureType'>,
    typedSigner?: SolanaTypedSigner
): boolean {
    const messageVersion = signed[signingDomain.length];
    const key = copyBytes(publicKey);
    const sig = copyBytes(signature);
    if (!key || !sig) return false;

    if (!Array.isArray(features)) return false;
    const typed = features.includes('solana:typedSigner');
    if (typed !== !!typedSigner) return false;
    if (typedSigner) {
        const signerKey = copyBytes(typedSigner.publicKey);
        if (typedSigner.address !== address || !signerKey || !bytesEqual(signerKey, key)) return false;
    }

    // Only the original feature (which signs version 1 messages) may omit the signature type.
    const scheme = signatureType === undefined && messageVersion === 1 ? 'ed25519' : signatureType;
    if (typedSigner ? typedSigner.signatureScheme !== scheme : scheme !== 'ed25519') return false;

    if (scheme === 'ed25519') {
        return (
            sig.length === 64 &&
            addressMatchesPublicKey(address, key) &&
            ed25519.verify(sig, signed, key, { zip215: false })
        );
    }

    if (scheme !== 'ml-dsa-44' || messageVersion !== 2 || !typedSigner || !('bump' in typedSigner)) return false;
    const { bump } = typedSigner;
    if (!Number.isInteger(bump) || bump < 0 || bump > 255) return false;
    if (key.length !== ml_dsa44.lengths.publicKey || sig.length !== ml_dsa44.lengths.signature) return false;

    // SIMD-0759 permits any valid bump, including a noncanonical one.
    const signerAddress = sha256
        .create()
        .update(encoder.encode('typed-signer'))
        .update(Uint8Array.of(0x01))
        .update(sha256(key))
        .update(Uint8Array.of(bump))
        .update(new Uint8Array(32)) // System Program
        .update(encoder.encode('ProgramDerivedAddress'))
        .digest();
    const derived = getAddressDecoder().decode(signerAddress);
    return (
        derived === address &&
        isOffCurveAddress(derived) &&
        ml_dsa44.verify(sig, signed, key, { context: signerAddress })
    );
}

function compareBytes(a: Uint8Array, b: Uint8Array): number {
    for (let i = 0; i < a.length; i++) {
        const difference = a[i]! - b[i]!;
        if (difference) return difference;
    }
    return 0;
}

/**
 * @internal Return the message body only if the preamble matches the request and includes the signing account.
 */
export function getOffchainMessageContent(
    signed: Uint8Array,
    version: number,
    address: string,
    requiredSigners: SolanaSignOffchainMessageInput['requiredSigners']
): Uint8Array | null {
    if (version !== 1 && version !== 2) return null;
    if (!Array.isArray(requiredSigners)) return null;
    const count = requiredSigners.length;
    if (count < 1 || count > 255) return null;
    let offset = signingDomain.length;
    if (!bytesEqual(signed.subarray(0, offset), signingDomain)) return null;
    if (signed[offset++] !== version || signed[offset++] !== count) return null;

    const signers: Uint8Array[] = [];
    for (let i = 0; i < count; i++) {
        const bytes = copyBytes(requiredSigners[i]);
        if (bytes?.length !== 32) return null;
        signers.push(bytes);
    }
    const decoder = getAddressDecoder();
    if (!signers.some((signer) => decoder.decode(signer) === address)) return null;
    signers.sort(compareBytes);
    for (const [i, signer] of signers.entries()) {
        if (i > 0 && bytesEqual(signer, signers[i - 1]!)) return null;
        if (!bytesEqual(signed.subarray(offset, offset + 32), signer)) return null;
        offset += 32;
    }
    return signed.subarray(offset);
}
