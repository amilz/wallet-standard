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

    const walletAccount = null as unknown as WalletAccount;

    // An Ed25519 account has no bump.
    {
        ({ ...walletAccount, signatureScheme: 'ed25519' }) satisfies SolanaTypedSignerAccount;
    }

    // An ML-DSA-44 account has a bump.
    {
        ({ ...walletAccount, bump: 255, signatureScheme: 'ml-dsa-44' }) satisfies SolanaTypedSignerAccount;

        // @ts-expect-error The bump is required for a scheme other than Ed25519.
        ({ ...walletAccount, signatureScheme: 'ml-dsa-44' }) satisfies SolanaTypedSignerAccount;
    }

    // The signature scheme tells whether the account has a bump.
    {
        const account = null as unknown as SolanaTypedSignerAccount;
        if (account.signatureScheme !== 'ed25519') {
            account.bump satisfies number;
        }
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
