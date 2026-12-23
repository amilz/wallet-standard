import { getAddressEncoder, isAddress } from '@solana/addresses';
import type { SolanaSignInInput, SolanaSignInOutput, SolanaTypedSigner } from '@solana/wallet-standard-features';
import { verifyMessageSignature } from './signMessage.js';
import { getOffchainMessageContent, verifyOffchainSignature } from './signOffchainMessage.js';
import { addressMatchesPublicKey, arraysEqual, bytesEqual, copyBytes } from './util.js';

/**
 * Verify a SIWS response against the requested fields and signing format.
 * Pass the account's typed signer when it lists `solana:typedSigner`.
 * Applications should supply the expected domain and enforce nonce and time constraints.
 */
export function verifySignIn(
    input: SolanaSignInInput,
    output: SolanaSignInOutput,
    typedSigner?: SolanaTypedSigner
): boolean {
    const { account, signedMessage, signedMessageFormat, signature, signatureType } = output;
    const { address, publicKey, features } = account;
    const signed = copyBytes(signedMessage);
    if (!signed) return false;

    const config = input.useOffchainMessage;
    if (config !== undefined) {
        const version = config?.messageVersion;
        if (version !== 1 && version !== 2) return false;
        if (signedMessageFormat === undefined) {
            if (version === 2) return false;
        } else if (signedMessageFormat?.kind !== 'offchainMessage' || signedMessageFormat.messageVersion !== version) {
            return false;
        }
        const text = deriveSignInMessageTextForAccount(input, address, signed);
        return (
            !!text &&
            verifyOffchainSignature({ address, publicKey, features }, signed, { signature, signatureType }, typedSigner)
        );
    }

    // Only legacy Ed25519 requests may be satisfied by a raw SIWS signature.
    if (signedMessageFormat !== undefined || (signatureType !== undefined && signatureType !== 'ed25519')) return false;
    const key = copyBytes(publicKey);
    if (!key || !addressMatchesPublicKey(address, key)) return false;
    const text = deriveSignInMessageTextForAccount(input, address, signed);
    if (!text) return false;
    return verifyMessageSignature({
        message: new TextEncoder().encode(text),
        signedMessage: signed,
        signature,
        publicKey: key,
    });
}

/** Derive the signed bytes, including the offchain preamble when requested, without verifying the signature. */
export function deriveSignInMessage(input: SolanaSignInInput, output: SolanaSignInOutput): Uint8Array | null {
    const signed = copyBytes(output.signedMessage);
    if (!signed) return null;
    const text = deriveSignInMessageTextForAccount(input, output.account.address, signed);
    if (!text) return null;
    if (!input.useOffchainMessage) return new TextEncoder().encode(text);
    return signed;
}

/** Derive the SIWS text without the offchain preamble or signature verification. */
export function deriveSignInMessageText(input: SolanaSignInInput, output: SolanaSignInOutput): string | null {
    return deriveSignInMessageTextForAccount(input, output.account.address, output.signedMessage);
}

function deriveSignInMessageTextForAccount(
    input: SolanaSignInInput,
    accountAddress: string,
    signedMessage: Uint8Array
): string | null {
    let content = signedMessage;
    if (input.useOffchainMessage !== undefined) {
        if (typeof accountAddress !== 'string' || !isAddress(accountAddress)) return null;
        const body = getOffchainMessageContent(
            signedMessage,
            input.useOffchainMessage?.messageVersion,
            accountAddress,
            [getAddressEncoder().encode(accountAddress)]
        );
        if (!body) return null;
        content = body;
    }
    const parsed = parseSignInMessage(content);
    if (!parsed) return null;

    if (input.domain !== undefined && input.domain !== parsed.domain) return null;
    if (input.address !== undefined && input.address !== parsed.address) return null;
    if (accountAddress !== parsed.address) return null;
    if (input.statement !== parsed.statement) return null;
    if (input.uri !== parsed.uri) return null;
    if (input.version !== parsed.version) return null;
    if (input.chainId !== parsed.chainId) return null;
    if (input.nonce !== parsed.nonce) return null;
    if (input.issuedAt !== parsed.issuedAt) return null;
    if (input.expirationTime !== parsed.expirationTime) return null;
    if (input.notBefore !== parsed.notBefore) return null;
    if (input.requestId !== parsed.requestId) return null;
    if (input.resources) {
        if (!parsed.resources) return null;
        if (!arraysEqual(input.resources, parsed.resources)) return null;
    } else if (parsed.resources) return null;

    const text = createSignInMessageText(parsed);
    if (input.useOffchainMessage && !bytesEqual(content, new TextEncoder().encode(text))) return null;
    return text;
}

/**
 * TODO: docs
 */
export type SolanaSignInInputWithRequiredFields = SolanaSignInInput &
    Required<Pick<SolanaSignInInput, 'domain' | 'address'>>;

/**
 * TODO: docs
 */
export function parseSignInMessage(message: Uint8Array): SolanaSignInInputWithRequiredFields | null {
    const text = new TextDecoder().decode(message);
    return parseSignInMessageText(text);
}

const DOMAIN = '(?<domain>[^\\n]+?) wants you to sign in with your Solana account:\\n';
const ADDRESS = '(?<address>[^\\n]+)(?:\\n|$)';
const STATEMENT = '(?:\\n(?<statement>[\\S\\s]*?)(?:\\n|$))??';
const URI = '(?:\\nURI: (?<uri>[^\\n]+))?';
const VERSION = '(?:\\nVersion: (?<version>[^\\n]+))?';
const CHAIN_ID = '(?:\\nChain ID: (?<chainId>[^\\n]+))?';
const NONCE = '(?:\\nNonce: (?<nonce>[^\\n]+))?';
const ISSUED_AT = '(?:\\nIssued At: (?<issuedAt>[^\\n]+))?';
const EXPIRATION_TIME = '(?:\\nExpiration Time: (?<expirationTime>[^\\n]+))?';
const NOT_BEFORE = '(?:\\nNot Before: (?<notBefore>[^\\n]+))?';
const REQUEST_ID = '(?:\\nRequest ID: (?<requestId>[^\\n]+))?';
const RESOURCES = '(?:\\nResources:(?<resources>(?:\\n- [^\\n]+)*))?';
const FIELDS = `${URI}${VERSION}${CHAIN_ID}${NONCE}${ISSUED_AT}${EXPIRATION_TIME}${NOT_BEFORE}${REQUEST_ID}${RESOURCES}`;
const MESSAGE = new RegExp(`^${DOMAIN}${ADDRESS}${STATEMENT}${FIELDS}\\n*$`);

/**
 * TODO: docs
 */
export function parseSignInMessageText(text: string): SolanaSignInInputWithRequiredFields | null {
    const match = MESSAGE.exec(text);
    if (!match) return null;
    const groups = match.groups;
    if (!groups) return null;

    return {
        domain: groups.domain!,

        address: groups.address!,
        statement: groups.statement,
        uri: groups.uri,
        version: groups.version,
        nonce: groups.nonce,
        chainId: groups.chainId,
        issuedAt: groups.issuedAt,
        expirationTime: groups.expirationTime,
        notBefore: groups.notBefore,
        requestId: groups.requestId,
        resources: groups.resources?.split('\n- ').slice(1),
    };
}

/**
 * TODO: docs
 */
export function createSignInMessage(input: SolanaSignInInputWithRequiredFields): Uint8Array {
    const text = createSignInMessageText(input);
    return new TextEncoder().encode(text);
}

/**
 * TODO: docs
 */
export function createSignInMessageText(input: SolanaSignInInputWithRequiredFields): string {
    // ${domain} wants you to sign in with your Solana account:
    // ${address}
    //
    // ${statement}
    //
    // URI: ${uri}
    // Version: ${version}
    // Chain ID: ${chain}
    // Nonce: ${nonce}
    // Issued At: ${issued-at}
    // Expiration Time: ${expiration-time}
    // Not Before: ${not-before}
    // Request ID: ${request-id}
    // Resources:
    // - ${resources[0]}
    // - ${resources[1]}
    // ...
    // - ${resources[n]}

    let message = `${input.domain} wants you to sign in with your Solana account:\n`;
    message += `${input.address}`;

    if (input.statement) {
        message += `\n\n${input.statement}`;
    }

    const fields: string[] = [];
    if (input.uri) {
        fields.push(`URI: ${input.uri}`);
    }
    if (input.version) {
        fields.push(`Version: ${input.version}`);
    }
    if (input.chainId) {
        fields.push(`Chain ID: ${input.chainId}`);
    }
    if (input.nonce) {
        fields.push(`Nonce: ${input.nonce}`);
    }
    if (input.issuedAt) {
        fields.push(`Issued At: ${input.issuedAt}`);
    }
    if (input.expirationTime) {
        fields.push(`Expiration Time: ${input.expirationTime}`);
    }
    if (input.notBefore) {
        fields.push(`Not Before: ${input.notBefore}`);
    }
    if (input.requestId) {
        fields.push(`Request ID: ${input.requestId}`);
    }
    if (input.resources) {
        fields.push(`Resources:`);
        for (const resource of input.resources) {
            fields.push(`- ${resource}`);
        }
    }
    if (fields.length) {
        message += `\n\n${fields.join('\n')}`;
    }

    return message;
}
