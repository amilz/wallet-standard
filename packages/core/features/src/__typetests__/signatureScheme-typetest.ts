import type { WalletAccount } from '@wallet-standard/base';

import type { SolanaSignatureScheme, SolanaTypedSignerAccount } from '../signatureScheme.js';
import type { SolanaSignTransactionFeature, SolanaSignTransactionInput } from '../signTransaction.js';

// [DESCRIBE] `SolanaTypedSignerAccount`
{
    // It can be used wherever a `WalletAccount` is expected.
    {
        const account = null as unknown as SolanaTypedSignerAccount;
        account satisfies WalletAccount;
        ({ account, transaction: new Uint8Array() }) satisfies SolanaSignTransactionInput;
    }

    // Its signature scheme can be ML-DSA-44.
    {
        'ml-dsa-44' satisfies SolanaTypedSignerAccount['signatureScheme'];
    }

    // Its signature scheme can't be Ed25519.
    {
        // @ts-expect-error An Ed25519 account is a plain `WalletAccount`.
        'ed25519' satisfies SolanaTypedSignerAccount['signatureScheme'];
    }
}

// [DESCRIBE] `supportedSignatureSchemes`
{
    const feature = null as unknown as SolanaSignTransactionFeature['solana:signTransaction'];

    // It is optional.
    {
        ({
            signTransaction: feature.signTransaction,
            supportedTransactionVersions: ['legacy', 0, 1, 2],
            version: '1.0.0',
        }) satisfies SolanaSignTransactionFeature['solana:signTransaction'];
    }

    // It lists signature schemes.
    {
        ({
            signTransaction: feature.signTransaction,
            supportedSignatureSchemes: ['ed25519', 'ml-dsa-44'],
            supportedTransactionVersions: ['legacy', 0, 1, 2],
            version: '1.0.0',
        }) satisfies SolanaSignTransactionFeature['solana:signTransaction'];

        // @ts-expect-error Only the schemes of SIMD-0759 are supported.
        'falcon-512' satisfies SolanaSignatureScheme;
    }
}
