import { ed25519 } from '@noble/curves/ed25519';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { getAddressDecoder } from '@solana/addresses';
import type { SolanaSignOffchainMessageInput, SolanaTypedSigner } from '@solana/wallet-standard-features';
import vectors from '../../../../../test-vectors/offchain-message-v2.json';
import { verifySignOffchainMessage } from '../signOffchainMessage.js';
import { createSignInMessage, verifySignIn } from '../signIn.js';

const hex = (value: string) => new Uint8Array(Buffer.from(value, 'hex'));
const ed = vectors.signers[0]!;
const ml = vectors.signers[1]!;
const publicKey = hex(ed.publicKey);
const account = { address: ed.address, publicKey, features: [], chains: [] };
const mlAccount = {
    address: ml.address,
    publicKey: hex(ml.publicKey),
    features: ['solana:typedSigner'] as const,
    chains: [],
};
const typedSigner = { ...mlAccount, signatureScheme: 'ml-dsa-44', bump: ml.bump! } as const;
const domain = hex('ff736f6c616e61206f6666636861696e');

function sign(bytes: Uint8Array) {
    return {
        signedOffchainMessage: bytes,
        signature: ed25519.sign(bytes, hex(ed.seed)),
        signatureType: 'ed25519' as const,
    };
}

describe('verifySignOffchainMessage()', () => {
    for (const vector of vectors.messages) {
        for (const entry of vector.signatures) {
            const signer = entry.scheme === 'ed25519' ? undefined : typedSigner;
            const requiredSigners = vector.signerAddresses.map(hex).reverse();
            const input = {
                account: signer ? mlAccount : account,
                messageVersion: 2,
                message: vector.content,
                requiredSigners,
            } as const;
            const output = {
                signedOffchainMessage: hex(vector.message),
                signature: hex(entry.signature),
                signatureType: signer?.signatureScheme ?? 'ed25519',
            } as const;
            it(`verifies the ${entry.scheme} vector with ${requiredSigners.length} signer(s) without mutating the input`, () => {
                expect(verifySignOffchainMessage(input, output, signer)).toBe(true);
                expect(requiredSigners).toEqual(vector.signerAddresses.map(hex).reverse());
                expect(verifySignOffchainMessage({ ...input, message: 'other' }, output, signer)).toBe(false);
                expect(
                    verifySignOffchainMessage({ ...input, requiredSigners: [new Uint8Array(32)] }, output, signer)
                ).toBe(false);
                expect(verifySignOffchainMessage(input, { ...output, signatureType: undefined }, signer)).toBe(false);
                expect(
                    verifySignOffchainMessage(input, { ...output, signature: output.signature.slice(1) }, signer)
                ).toBe(false);
                const signature = output.signature.slice();
                signature[0] = signature[0]! ^ 1;
                expect(verifySignOffchainMessage(input, { ...output, signature }, signer)).toBe(false);
            });
        }
    }

    const input: SolanaSignOffchainMessageInput = {
        account,
        messageVersion: 2,
        message: 'Hi',
        requiredSigners: [publicKey],
    };
    const body = new TextEncoder().encode(input.message);
    const signed = new Uint8Array([...domain, 2, 1, ...publicKey, ...body]);
    const output = sign(signed);

    it('accepts version 1 Ed25519 messages with an empty body and implicit signature type', () => {
        const v1 = { ...input, messageVersion: 1, message: '' } as const;
        const result = sign(new Uint8Array([...domain, 1, 1, ...publicKey]));
        expect(verifySignOffchainMessage(v1, { ...result, signatureType: undefined })).toBe(true);
        expect(verifySignOffchainMessage(input, result)).toBe(false);
    });

    it('binds the signature to the version, signing domain, signer count and exact UTF-8 bytes', () => {
        for (const i of [0, 16, 17, 18, 50]) {
            const changed = signed.slice();
            changed[i] = changed[i]! ^ 1;
            expect(verifySignOffchainMessage(input, sign(changed))).toBe(false);
        }
        expect(verifySignOffchainMessage(input, sign(new Uint8Array([...signed, 0])))).toBe(false);
        expect(verifySignOffchainMessage(input, sign(body))).toBe(false);
        const message = '\ufeffcafe\u0301🦊';
        const bytes = new Uint8Array([...signed.slice(0, 50), ...new TextEncoder().encode(message)]);
        expect(verifySignOffchainMessage({ ...input, message }, sign(bytes))).toBe(true);
        expect(verifySignOffchainMessage({ ...input, message: message.normalize() }, sign(bytes))).toBe(false);
    });

    it.each(['', '\ud800', '\udfff'])('rejects invalid version 2 text %j even if signed', (message) => {
        const bytes = new Uint8Array([...signed.slice(0, 50), ...new TextEncoder().encode(message)]);
        expect(verifySignOffchainMessage({ ...input, message }, sign(bytes))).toBe(false);
    });

    it('rejects invalid signer sets even with valid signatures', () => {
        const other = new Uint8Array(32);
        for (const requiredSigners of [
            [],
            [other],
            [publicKey, publicKey],
            [publicKey, other],
            [publicKey, other.slice(1)],
            Array(256).fill(publicKey),
        ]) {
            const bytes = new Uint8Array([
                ...domain,
                2,
                requiredSigners.length,
                ...requiredSigners.flatMap((k) => [...k]),
                ...body,
            ]);
            expect(verifySignOffchainMessage({ ...input, requiredSigners }, sign(bytes))).toBe(false);
        }
    });

    it('checks the account, advertised typed signer and signature scheme together', () => {
        const typed = { ...input, account: { ...account, features: ['solana:typedSigner'] as const } };
        const signer: SolanaTypedSigner = { ...account, signatureScheme: 'ed25519' };
        expect(verifySignOffchainMessage(typed, output, signer)).toBe(true);
        expect(verifySignOffchainMessage(typed, output)).toBe(false);
        expect(verifySignOffchainMessage(typed, output, { ...signer, address: ml.address })).toBe(false);
        expect(verifySignOffchainMessage(typed, output, { ...signer, publicKey: new Uint8Array(32) })).toBe(false);
        expect(verifySignOffchainMessage(input, { ...output, signatureType: 'ml-dsa-44' })).toBe(false);
        expect(verifySignOffchainMessage({ ...input, account: { ...account, address: ml.address } }, output)).toBe(
            false
        );
    });

    it('rejects small-order Ed25519 keys', () => {
        const key = new Uint8Array(32);
        const signature = new Uint8Array(64);
        signature[0] = 1;
        const signedOffchainMessage = new Uint8Array([...domain, 2, 1, ...key, ...body]);
        expect(
            verifySignOffchainMessage(
                {
                    ...input,
                    account: { ...account, publicKey: key, address: getAddressDecoder().decode(key) },
                    requiredSigners: [key],
                },
                { signedOffchainMessage, signature, signatureType: 'ed25519' }
            )
        ).toBe(false);
    });

    // Addresses derived independently from the vector key. Bump 254 is canonical.
    it.each([
        { bump: 255, addressBytes: '7615036626ec66c72a6b72bdadfb53bcee5d317d9836333d6994563b3d2a8a12', valid: false },
        { bump: 253, addressBytes: '20f66002a153a096f48d1072f1069241196d61f32cc87f2a37bee8fd1704c078', valid: true },
    ])('requires an off-curve ML-DSA-44 address for bump $bump', ({ bump, addressBytes, valid }) => {
        const context = hex(addressBytes);
        const address = getAddressDecoder().decode(context);
        const signedOffchainMessage = new Uint8Array([...domain, 2, 1, ...context, ...body]);
        const { secretKey } = ml_dsa44.keygen(hex(ml.keyGenerationSeed!));
        const signature = ml_dsa44.sign(signedOffchainMessage, secretKey, { context });
        expect(
            verifySignOffchainMessage(
                { ...input, account: { ...mlAccount, address }, requiredSigners: [context] },
                { signedOffchainMessage, signature, signatureType: 'ml-dsa-44' },
                { ...typedSigner, address, bump }
            )
        ).toBe(valid);
    });

    it('requires the ML-DSA-44 key, bump and address context', () => {
        const vector = vectors.messages[1]!;
        const request = {
            ...input,
            account: mlAccount,
            requiredSigners: [hex(ml.addressBytes)],
            message: vector.content,
        };
        const result = {
            signedOffchainMessage: hex(vector.message),
            signature: hex(vector.signatures[0]!.signature),
            signatureType: 'ml-dsa-44',
        } as const;
        expect(verifySignOffchainMessage(request, result)).toBe(false);
        for (const bump of [0, 254.5, 510, -2]) {
            expect(verifySignOffchainMessage(request, result, { ...typedSigner, bump })).toBe(false);
        }
        const { secretKey } = ml_dsa44.keygen(hex(ml.keyGenerationSeed!));
        const signature = ml_dsa44.sign(result.signedOffchainMessage, secretKey);
        expect(verifySignOffchainMessage(request, { ...result, signature }, typedSigner)).toBe(false);
        expect(verifySignOffchainMessage({ ...request, messageVersion: 1 }, result, typedSigner)).toBe(false);
    });
});

it('verifies a version 2 SIWS request with an ML-DSA-44 account', () => {
    const input = { domain: 'example.com', nonce: '12345678', useOffchainMessage: { messageVersion: 2 } } as const;
    const context = hex(ml.addressBytes);
    const content = createSignInMessage({ ...input, address: ml.address });
    const signedMessage = new Uint8Array([...domain, 2, 1, ...context, ...content]);
    const { secretKey } = ml_dsa44.keygen(hex(ml.keyGenerationSeed!));
    const output = {
        account: mlAccount,
        signedMessage,
        signature: ml_dsa44.sign(signedMessage, secretKey, { context }),
        signatureType: 'ml-dsa-44',
        signedMessageFormat: { kind: 'offchainMessage', messageVersion: 2 },
    } as const;
    expect(verifySignIn(input, output, typedSigner)).toBe(true);
    expect(verifySignIn(input, output)).toBe(false);
});
