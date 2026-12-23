import type { ReadonlyUint8Array, WalletAccount } from '@wallet-standard/base';

import type {
    SolanaOffchainMessageVersion,
    SolanaSignOffchainMessageFeature,
    SolanaSignOffchainMessageInput,
    SolanaSignOffchainMessageInputV1,
    SolanaSignOffchainMessageInputV2,
    SolanaSignOffchainMessageMethod,
    SolanaSignOffchainMessageOutput,
    SolanaSignOffchainMessageVersion,
} from '../signOffchainMessage.js';

const account = null as unknown as WalletAccount;

// [DESCRIBE] `SolanaSignOffchainMessageInput`
{
    // It is either a version 1 or a version 2 input.
    {
        const input = null as unknown as SolanaSignOffchainMessageInput;
        input satisfies SolanaSignOffchainMessageInputV1 | SolanaSignOffchainMessageInputV2;
    }

    // The `messageVersion` discriminates the input.
    {
        const input = null as unknown as SolanaSignOffchainMessageInput;
        if (input.messageVersion === 2) {
            input satisfies SolanaSignOffchainMessageInputV2;
        } else {
            input satisfies SolanaSignOffchainMessageInputV1;
        }
    }
}

// [DESCRIBE] `SolanaSignOffchainMessageInputV2`
{
    // A fully specified version 2 input satisfies the type.
    {
        ({
            account,
            message: 'Hello, world!',
            messageVersion: 2,
            requiredSigners: [new Uint8Array(32)],
        }) satisfies SolanaSignOffchainMessageInputV2;
    }

    // The `messageVersion` must be exactly `2`.
    {
        // @ts-expect-error Version 1 is not the version of a version 2 input.
        1 satisfies SolanaSignOffchainMessageInputV2['messageVersion'];
    }

    // It rejects signers that are not byte arrays.
    {
        // @ts-expect-error An encoded address is not the bytes of an address.
        const requiredSigners: SolanaSignOffchainMessageInputV2['requiredSigners'] = [account.address];
    }
}

// [DESCRIBE] `SolanaSignOffchainMessageInputV1`
{
    // A fully specified version 1 input satisfies the type.
    {
        ({
            account,
            message: '',
            messageVersion: 1,
            requiredSigners: [new Uint8Array()],
        }) satisfies SolanaSignOffchainMessageInputV1;
    }

    // The `messageVersion` must be exactly `1`.
    {
        // @ts-expect-error Version 0 is not a supported message version.
        0 satisfies SolanaSignOffchainMessageInputV1['messageVersion'];
    }
}

// [DESCRIBE] `requiredSigners` ergonomics with `WalletAccount`
{
    // It accepts the public key of a `WalletAccount` directly, without casting.
    // `WalletAccount['publicKey']` is a `ReadonlyUint8Array`, so requiring `Uint8Array` here would
    // force callers to cast.
    {
        ({
            account,
            message: '',
            messageVersion: 1,
            requiredSigners: [account.publicKey],
        }) satisfies SolanaSignOffchainMessageInputV1;
    }

    // It accepts an array of `WalletAccount` public keys built with `.map()`, without casting.
    // A plain array (rather than a non-empty tuple) means `.map()` results need no `as [...]` cast.
    {
        const accounts = null as unknown as WalletAccount[];
        const requiredSigners = accounts.map((a) => a.publicKey);
        requiredSigners satisfies SolanaSignOffchainMessageInputV1['requiredSigners'];
    }

    // Its elements are `ReadonlyUint8Array` (the same type as `WalletAccount['publicKey']`).
    {
        const element = null as unknown as SolanaSignOffchainMessageInputV1['requiredSigners'][number];
        element satisfies ReadonlyUint8Array;
        element satisfies WalletAccount['publicKey'];
    }

    // It rejects values that are not byte arrays.
    {
        // @ts-expect-error A list of strings is not a list of public keys.
        const requiredSigners: SolanaSignOffchainMessageInputV1['requiredSigners'] = ['not a public key'];
    }
}

// [DESCRIBE] `SolanaSignOffchainMessageOutput`
{
    // A minimal output satisfies the type.
    {
        ({
            signature: new Uint8Array(),
            signedOffchainMessage: new Uint8Array(),
        }) satisfies SolanaSignOffchainMessageOutput;
    }

    // `signatureType`, when present, must be a Solana signature scheme.
    {
        ({
            signature: new Uint8Array(),
            signatureType: 'ed25519',
            signedOffchainMessage: new Uint8Array(),
        }) satisfies SolanaSignOffchainMessageOutput;

        ({
            signature: new Uint8Array(),
            signatureType: 'ml-dsa-44',
            signedOffchainMessage: new Uint8Array(),
        }) satisfies SolanaSignOffchainMessageOutput;

        ({
            signature: new Uint8Array(),
            // @ts-expect-error `'secp256k1'` is not a Solana signature scheme.
            signatureType: 'secp256k1',
            signedOffchainMessage: new Uint8Array(),
        }) satisfies SolanaSignOffchainMessageOutput;
    }

    // The `signature` can be readonly.
    {
        null as unknown as ReadonlyUint8Array satisfies SolanaSignOffchainMessageOutput['signature'];
    }

    // The `signedOffchainMessage` can be readonly.
    {
        null as unknown as ReadonlyUint8Array satisfies SolanaSignOffchainMessageOutput['signedOffchainMessage'];
    }
}

// [DESCRIBE] `SolanaSignOffchainMessageMethod`
{
    // It is variadic over inputs and resolves to a list of outputs.
    {
        const signOffchainMessage = null as unknown as SolanaSignOffchainMessageMethod;
        const input = null as unknown as SolanaSignOffchainMessageInput;
        signOffchainMessage(input, input) satisfies Promise<readonly SolanaSignOffchainMessageOutput[]>;
    }
}

// [DESCRIBE] `SolanaSignOffchainMessageFeature`
{
    // The feature is keyed by the `solana:signOffchainMessage` identifier.
    {
        const feature = null as unknown as SolanaSignOffchainMessageFeature;
        feature['solana:signOffchainMessage'].version satisfies SolanaSignOffchainMessageVersion;
        feature['solana:signOffchainMessage']
            .supportedMessageVersions satisfies readonly SolanaOffchainMessageVersion[];
        feature['solana:signOffchainMessage'].signOffchainMessage satisfies SolanaSignOffchainMessageMethod;
    }
}

// [DESCRIBE] `SolanaSignOffchainMessageVersion`
{
    // The feature API versions are `'1.0.0'` and `'2.0.0'`.
    {
        '1.0.0' satisfies SolanaSignOffchainMessageVersion;
        '2.0.0' satisfies SolanaSignOffchainMessageVersion;
        // @ts-expect-error `'3.0.0'` is not a supported feature API version.
        '3.0.0' satisfies SolanaSignOffchainMessageVersion;
    }
}

// [DESCRIBE] `SolanaOffchainMessageVersion`
{
    // The supported offchain message specification versions are `1` and `2`.
    {
        1 satisfies SolanaOffchainMessageVersion;
        2 satisfies SolanaOffchainMessageVersion;
        // @ts-expect-error `0` is not a supported offchain message specification version.
        0 satisfies SolanaOffchainMessageVersion;
    }
}
