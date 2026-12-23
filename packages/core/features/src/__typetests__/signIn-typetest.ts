import type { SolanaSignInFeature, SolanaSignInOutputV2 } from '../signIn.js';

const feature = null as unknown as SolanaSignInFeature['solana:signIn'];
if (feature.version !== '1.0.0') {
    feature.signIn({ useOffchainMessage: { messageVersion: 1 } });
}

if (feature.version === '2.0.0') {
    feature.signIn({ useOffchainMessage: { messageVersion: 2 } }) satisfies Promise<readonly SolanaSignInOutputV2[]>;
    feature.signIn({ useOffchainMessage: { messageVersion: 1 } });
    // @ts-expect-error Raw SIWS has no version 2 signing path.
    feature.signIn({ domain: 'example.com' });
    // @ts-expect-error Every sign-in requires an explicit offchain message version.
    feature.signIn();
} else if (feature.version === '1.1.0') {
    feature.signIn({ useOffchainMessage: { messageVersion: 1 } });
    // @ts-expect-error Offchain message version 2 requires feature version 2.0.0.
    feature.signIn({ useOffchainMessage: { messageVersion: 2 } });
    feature.signIn({ domain: 'example.com' });
} else {
    feature.signIn({ domain: 'example.com' });
    // @ts-expect-error Feature version 1.0.0 only signs raw SIWS text.
    feature.signIn({ useOffchainMessage: { messageVersion: 1 } });
}
