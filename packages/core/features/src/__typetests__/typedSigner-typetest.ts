import type { WalletAccount } from '@wallet-standard/base';

import type { SolanaSignatureScheme } from '../signatureScheme.js';
import type { SolanaTypedSigner, SolanaTypedSignerFeature } from '../typedSigner.js';

// [DESCRIBE] `SolanaTypedSigner`
{
    const account = null as unknown as WalletAccount;
    const { address, publicKey } = account;

    // An Ed25519 signer has no bump.
    {
        ({ address, publicKey, signatureScheme: 'ed25519' }) satisfies SolanaTypedSigner;

        // @ts-expect-error An Ed25519 signer has no bump.
        ({ address, bump: 255, publicKey, signatureScheme: 'ed25519' }) satisfies SolanaTypedSigner;
    }

    // An ML-DSA-44 signer has a bump.
    {
        ({ address, bump: 255, publicKey, signatureScheme: 'ml-dsa-44' }) satisfies SolanaTypedSigner;

        // @ts-expect-error The bump is required for a scheme other than Ed25519.
        ({ address, publicKey, signatureScheme: 'ml-dsa-44' }) satisfies SolanaTypedSigner;
    }

    // The signature scheme tells whether the signer has a bump.
    {
        const signer = null as unknown as SolanaTypedSigner;
        if (signer.signatureScheme !== 'ed25519') {
            signer.bump satisfies number;
        }
    }

    // Only the schemes of SIMD-0759 are supported.
    {
        // @ts-expect-error Falcon is not a scheme of SIMD-0759.
        'falcon-512' satisfies SolanaSignatureScheme;
    }
}

// [DESCRIBE] `SolanaTypedSignerFeature`
{
    const feature = null as unknown as SolanaTypedSignerFeature['solana:typedSigner'];

    // It describes an account by its address, so a copy of the account still finds its typed signer.
    {
        const account = null as unknown as WalletAccount;
        const signer = feature.getTypedSigner(account.address);
        signer satisfies SolanaTypedSigner | undefined;
    }

    // It lists the signature schemes of the accounts of the wallet.
    {
        ({
            getTypedSigner: feature.getTypedSigner,
            supportedSignatureSchemes: ['ed25519', 'ml-dsa-44'],
            version: '1.0.0',
        }) satisfies SolanaTypedSignerFeature['solana:typedSigner'];

        // @ts-expect-error The signature schemes are required.
        const withoutSchemes: SolanaTypedSignerFeature['solana:typedSigner'] = {
            getTypedSigner: feature.getTypedSigner,
            version: '1.0.0',
        };
        withoutSchemes satisfies unknown;
    }
}
